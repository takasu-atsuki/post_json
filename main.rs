use clap::{Args, Parser, Subcommand};

use anyhow::{Context, Result};
use chrono::{TimeZone, Utc};
use chrono_tz::Asia::Tokyo;
use dotenv;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::env;

use std::fs::File;
use std::io::{BufRead, BufReader, Write};

//APIのパラメータチェックモジュール
mod check_fn;
use check_fn::check::CheckFile;

//APIのJSONファイルにコピーのモジュール
mod copy;
use copy::copy::CopyFile;

//APIのリクエスト送信のモジュールに必要なクレート
mod send;
use rand::prelude::*;
use reqwest::{Client, Response};
use send::send::{read_file, RequestDetail};
use uuid::timestamp::{context::Context as Temp, Timestamp};
use uuid::Uuid;

//アプリケーションの全体
#[derive(Parser)]
#[command(version, about, long_about = None)]
#[command(propagate_version = true)]
struct App {
    #[command(subcommand)]
    command: Commands,
}

//各コマンド設定(追加ある場合はこちらに記載することで他の機能を追加できる)
// api-checker <Commands> で実行できる
#[derive(Subcommand)]
enum Commands {
    ///src_fileとtarget_fileのAPIパラメータの比較をする(結果記載のテキストファイルを生成する)
    ///使用方法：api-checker check src_file.txt target_file.txt
    Check(CheckFile),
    ///コマンドに渡したターゲットファイルの中身を.envの{CREATEFILENAME}.jsonにして作成する
    ///使用方法：api-checker copy target_file.txt
    Copy(CopyFile),
    ///コマンドに渡したjsonファイル名をパラメータに.envに設定した{REQUEST_URL}URLにHTTP通信(POST)を実行する
    /// 使用方法：api-checker send copy.json
    SendOnce(RequestDetail),
    SendRepeat(RequestsDetail),
}

#[tokio::main]
async fn main() -> Result<()> {
    let mode = dotenv::var("DEBUG").unwrap().parse::<bool>()?;

    match mode {
        true => {
            //DEBUGがtrueの場合にチェック実行
            NormalExecute::run().unwrap();
        }
        false => {
            let app = App::parse();

            match app.command {
                Commands::Check(args) => args.run()?,
                Commands::Copy(args) => args.run()?,
                Commands::SendOnce(args) => args.run().await?,
                Commands::SendRepeat(args) => args.run().await?,
            }
        }
    }
    Ok(())
}

//////////////////////////////////////////////////////////////////////////////////////////

#[derive(Args)]
struct RequestsDetail {
    end_count: u64,
    // read_file: String,
}

impl RequestsDetail {
    async fn run(&self) -> Result<()> {
        let context = UuidContext::new();
        let read_parameter =
            read_file("copy.json").context("元パラメータのJSONファイルが読み取れませんでした。")?;

        //削除する予定のキーを.envから読み取り元々のJSONファイルから削除する
        let delete_key = dotenv::var("DELETE_KEY").context(
            ".envファイルのDELETE_KEYに削除したいキーをカンマ区切りで指定してください。",
        )?;
        let delete_key: Vec<&str> = delete_key.split(",").collect();

        //読み込んだJSONファイルから削除するキーを検索して取り除く
        let send_parameter = search_parameter(read_parameter, delete_key);
        //参考にするJSONファイルを読み込む
        let compare_parameter = read_file("compare.json")
            .context("キーと値の参考のJSONファイルが読み取れませんでした。")?;
        println!("{:?}", send_parameter);
        //参考にしたJSONファイルと送信パラメータを比較して値を更新するものは更新してキーが足りないものはキーと値を追加する。
        let mut send_parameter = insert_parameter(send_parameter, compare_parameter);
        let url: String = dotenv::var("REQUEST_URL")
            .context(".envファイルのREQUEST_URLにPOSTしたい送信先URLを入力してください。")?;
        let sender = RequestSender::new(Client::new(), &url);

        let from_points = dotenv::var("FROM_PARAMETERS").unwrap();
        let from_points = from_points.split(",").collect();
        let to_points = dotenv::var("TO_PARAMETERS").unwrap();
        let to_points = to_points.split(",").collect();
        //各.envファイルに記載の繰り返しのオブジェクトを作成する。
        let origin_destination_points = OriginDestinationPoints::new(&from_points, &to_points);

        //.envに設定したカウントになるまでAPI送信を続ける
        for now_count in 1..=self.end_count {
            match dotenv::var("USE_ID").unwrap().parse::<usize>().unwrap() {
                1 => {
                    let task_id = TaskID::new(&context.context);
                    send_parameter
                        .insert(dotenv::var("ID_PARAMETER_NAME").unwrap(), task_id.unique_id);
                    origin_destination_points.points.iter().for_each(|point| {
                        send_parameter
                            .insert(dotenv::var("FROM_ID").unwrap(), point.from.to_string());
                        send_parameter.insert(dotenv::var("TO_ID").unwrap(), point.to.to_string());
                    });
                    let res = sender.send(&send_parameter).await?;
                    if let Err(e) = res.error_for_status() {
                        println!("{}:{}", reqwest::StatusCode::BAD_REQUEST, e);
                    };
                    println!("{}回目のリクエスト", now_count);
                }
                _ => {
                    let res = sender.send(&send_parameter).await?;
                    println!("{:?}", res);
                }
            }
        }
        Ok(())
    }
}

#[derive(Debug)]
struct UuidContext {
    context: Temp,
}

impl UuidContext {
    fn new() -> Self {
        let mut rng = rand::rng();
        let rand_num: u16 = rng.random();
        let context = Temp::new(rand_num);
        Self { context }
    }
}

#[derive(Debug)]
struct TaskID {
    unique_id: String,
}

impl TaskID {
    fn new(context: &Temp) -> Self {
        let timestamp = Timestamp::now(&context);
        let create_uuid = Uuid::new_v6(timestamp, &[1, 2, 3, 4, 5, 6]);
        let create_uuid = create_uuid.to_string();
        let create_uuid = create_uuid.as_str()[0..30].trim().to_string();
        let now_time = Utc::now().naive_utc();
        //使用する場合に追加する。
        let mut unique_id = Tokyo
            .from_utc_datetime(&now_time)
            .to_string()
            .replace("JST", "")
            .replace(" ", "");
        unique_id.push_str(&create_uuid);
        Self { unique_id }
    }
}

///最初のファイルから削除するパラメータを渡して削除する
pub fn search_parameter(
    mut parameter: BTreeMap<String, String>,
    target_keys: Vec<&str>,
) -> BTreeMap<String, String> {
    for target_key in target_keys.into_iter() {
        if let Some(_value) = parameter.get(target_key) {
            parameter.remove(target_key);
        }
    }
    parameter
}

///送信パラメータに必要なパラメータを追加する関数
pub fn insert_parameter(
    mut parameter: BTreeMap<String, String>,
    insert_parameters: BTreeMap<String, String>,
) -> BTreeMap<String, String> {
    insert_parameters.iter().for_each(|insert_parameter| {
        match parameter.get_mut(insert_parameter.0) {
            Some(value) => {
                if *value != insert_parameter.1.to_string() {
                    *value = insert_parameter.1.to_string()
                }
            }
            None => {
                parameter.insert(
                    insert_parameter.0.to_string(),
                    insert_parameter.1.to_string(),
                );
                ()
            }
        }
    });
    parameter
}

#[derive(Debug)]
struct RequestSender<'a> {
    client: Client,
    url: &'a str,
}

impl<'a> RequestSender<'a> {
    fn new(client: Client, url: &'a str) -> Self {
        Self { client, url }
    }
    async fn send(&self, send_parameter: &BTreeMap<String, String>) -> Result<Response> {
        let res = self
            .client
            .post(self.url)
            .json(send_parameter)
            .send()
            .await?;
        Ok(res)
    }
}

#[derive(Debug)]
struct OriginDestinationPoints<'a> {
    points: Vec<OriginDestinationPoint<'a>>,
}

impl<'a> OriginDestinationPoints<'a> {
    fn new(from_points: &'a Vec<&str>, to_points: &'a Vec<&str>) -> Self {
        let mut points: Vec<OriginDestinationPoint> = vec![];
        if from_points.len() == to_points.len() {
            for i in 0..from_points.len() {
                let origin_destination_point = OriginDestinationPoint::new(
                    from_points.get(i).unwrap(),
                    to_points.get(i).unwrap(),
                );
                points.push(origin_destination_point);
            }
        }
        Self { points }
    }
}

//TO→FROM, FROM→TOのように繰り返し作業する場合のパラメータ用オブジェクト
#[derive(Debug)]
struct OriginDestinationPoint<'a> {
    from: &'a str,
    to: &'a str,
}

impl<'a> OriginDestinationPoint<'a> {
    fn new(from_point: &'a str, to_point: &'a str) -> Self {
        Self {
            from: from_point,
            to: to_point,
        }
    }

    fn exchange_point_object(self) -> Self {
        let Self { from, to } = self;
        Self { from: to, to: from }
    }
}

/////////////////////////////////////////////////////////////////////////////////////////

#[derive(Debug)]
struct FileParameter {
    parameters: Vec<Parameter>,
}

impl FileParameter {
    fn new() -> Self {
        Self {
            parameters: Vec::new(),
        }
    }
    fn parameters_in(&mut self, parameter: Parameter) {
        self.parameters.push(parameter);
    }
}

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
struct Parameter {
    key: String,
    value: String,
}

impl Parameter {
    fn new(key_value_text: Vec<String>) -> Self {
        Self {
            key: key_value_text.get(0).unwrap().to_string(),
            value: key_value_text.get(1).unwrap().to_string(),
        }
    }
}

#[derive(Debug)]
struct ResultParameters {
    parameters: Vec<ResultParameter>,
}

impl ResultParameters {
    fn new() -> Self {
        Self { parameters: vec![] }
    }
}

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
struct ResultParameter {
    key: String,
    value: String,
    content: String,
    source: String,
}

impl ResultParameter {
    fn new(key_value_text: Vec<String>, content: String, filename: String) -> Self {
        Self {
            key: key_value_text.get(0).unwrap().to_string(),
            value: key_value_text.get(1).unwrap().to_string(),
            content,
            source: filename,
        }
    }
}

#[derive(Debug)]
struct NormalExecute {}

impl NormalExecute {
    fn run() -> Result<()> {
        let path = env::current_dir()?;
        println!("starting dir: {}", path.display());

        let mut src_parameters = FileParameter::new();
        let mut target_parameters = FileParameter::new();

        let src_file = dotenv::var("SRC_FILE")?;

        let target_file = dotenv::var("TARGET_FILE")?;

        for text in BufReader::new(File::open(&src_file)?).lines() {
            let read_text = text?;
            if !read_text.starts_with("{") && !read_text.starts_with("}") {
                let key_value_text: Vec<String> =
                    read_text.trim().split(":").map(|x| x.to_string()).collect();
                let parameter = Parameter::new(key_value_text);
                src_parameters.parameters_in(parameter);
            }
        }

        for text in BufReader::new(File::open(&target_file).unwrap()).lines() {
            let read_text = text.unwrap();
            if !read_text.starts_with("{") && !read_text.starts_with("}") {
                let key_value_text: Vec<String> =
                    read_text.trim().split(":").map(|x| x.to_string()).collect();
                let parameter = Parameter::new(key_value_text);
                target_parameters.parameters_in(parameter);
            }
        }

        let mut difference_parameters = ResultParameters::new();

        for src_parameter in src_parameters.parameters.iter_mut() {
            if target_parameters.parameters.contains(src_parameter) {
                continue;
            } else {
                let mut content: String = "不明".to_string();
                let difference_key_parameters: Vec<bool> = target_parameters
                    .parameters
                    .iter()
                    .map(|parameter| parameter.key != src_parameter.key)
                    .collect();
                for detail in &difference_key_parameters {
                    match detail {
                        true => {
                            content = format!("difference parameter is key");
                        }
                        _ => (),
                    }
                }

                let difference_value_parameters: Vec<bool> = target_parameters
                    .parameters
                    .iter()
                    .map(|parameter| {
                        parameter.key == src_parameter.key && parameter.value != src_parameter.value
                    })
                    .collect();
                for detail in &difference_value_parameters {
                    match detail {
                        true => {
                            content = format!("difference parameter is value");
                        }
                        _ => (),
                    }
                }
                let difference_parameter = ResultParameter::new(
                    vec![
                        // let difference_parameter = Parameter::new(vec![
                        src_parameter.key.to_string(),
                        src_parameter.value.to_string(),
                    ],
                    content,
                    src_file.to_string(),
                );
                difference_parameters.parameters.push(difference_parameter);
            }
        }

        for target_parameter in target_parameters.parameters.iter_mut() {
            if src_parameters.parameters.contains(target_parameter) {
                continue;
            } else {
                let mut content: String = "不明".to_string();
                let difference_key_parameters: Vec<bool> = src_parameters
                    .parameters
                    .iter()
                    .map(|parameter| parameter.key != target_parameter.key)
                    .collect();
                for detail in difference_key_parameters {
                    match detail {
                        true => content = format!("difference parameter is key"),
                        _ => (),
                    }
                }
                let difference_value_parameters: Vec<bool> = src_parameters
                    .parameters
                    .iter()
                    .map(|parameter| {
                        parameter.key == target_parameter.key
                            && parameter.value != target_parameter.value
                    })
                    .collect();
                for detail in difference_value_parameters {
                    match detail {
                        true => content = format!("difference parameter is value"),
                        _ => (),
                    }
                }
                let difference_parameter = ResultParameter::new(
                    vec![
                        // let difference_parameter = Parameter::new(vec![
                        target_parameter.key.to_string(),
                        target_parameter.value.to_string(),
                    ],
                    content,
                    target_file.to_string(),
                );
                difference_parameters.parameters.push(difference_parameter);
            }
        }

        difference_parameters.parameters.sort();

        let mut write_record: Vec<String> = vec![];

        for difference_parameter in &difference_parameters.parameters {
            write_record.push(format!(
                "\n{}:{}\ncontent:{}\nfilename:{}",
                difference_parameter.key,
                difference_parameter.value.trim(),
                difference_parameter.content,
                difference_parameter.source
            ));
        }

        let mut new_file = File::create_new(format!(
            "D:/tmp/result_{}.txt",
            Tokyo
                .from_utc_datetime(&Utc::now().naive_utc())
                .format("%Y-%m-%d-%H-%M-%S")
        ))
        .unwrap();

        let write_result = write!(new_file, "{}", write_record.join("\n"));
        match write_result {
            Ok(_) => println!("APIチェック完了"),
            Err(_) => println!("APIチェック失敗"),
        }
        Ok(())
    }
}
