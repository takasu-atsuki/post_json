use chrono::{TimeZone, Utc};
use chrono_tz::Asia::Tokyo;
use dotenv;
use rand::prelude::*;
use serde::{Deserialize, Serialize};
use sqlx::{Pool, Sqlite};
use std::collections::BTreeMap;

use futures::stream::{self, StreamExt};
use log::info;
use reqwest::{Client, Response};
use serde_json::{json, Value};
use std::sync::Mutex;
use uuid::timestamp::{context::Context as Temp, Timestamp};
use uuid::Uuid;

use crate::check_fn::check::FileObject;
use crate::db_connect_fn;
use crate::login::User;

#[derive(Debug, Serialize)]
pub struct ResponseDatas {
    responses: Mutex<Vec<Value>>,
    content: Mutex<Vec<BTreeMap<String, String>>>,
    url: String,
}

impl ResponseDatas {
    fn new(
        responses: Mutex<Vec<Value>>,
        content: Mutex<Vec<BTreeMap<String, String>>>,
        url: String,
    ) -> Self {
        Self {
            responses,
            content,
            url,
        }
    }
}

#[derive(Debug, Deserialize, Clone)]
pub struct FrontendParameter {
    read_parameters: Option<FileObject>,
    send_url: String,
    del_key_parameters_list: Option<Vec<String>>,
    repeat_count: u32,
    unique_id_key_name: Option<String>,
    compare_parameters: Option<FileObject>,
}

#[derive(Debug)]
struct SendParameter {
    content: BTreeMap<String, String>,
}

impl SendParameter {
    fn new(content: &str) -> Self {
        let content: BTreeMap<String, String> = serde_json::from_str(content).unwrap();
        Self { content }
    }
    ///最初のファイルから削除するパラメータを渡して削除する
    pub fn search_parameter(&mut self, delete_keys: &[String]) {
        for target_key in delete_keys.iter() {
            if let Some(_value) = self.content.get(target_key) {
                self.content.remove(target_key);
            }
        }
    }

    ///送信パラメータに必要なパラメータを追加する関数
    pub fn insert_parameter(&mut self, insert_parameters: BTreeMap<String, String>) {
        insert_parameters.iter().for_each(|insert_parameter| {
            match self.content.get_mut(insert_parameter.0) {
                Some(value) => {
                    if value != &insert_parameter.1.to_string() {
                        *value = insert_parameter.1.to_string()
                    }
                }
                None => {
                    self.content.insert(
                        insert_parameter.0.to_string(),
                        insert_parameter.1.to_string(),
                    );
                }
            }
        });
    }
}

async fn send_post<'a>(
    frontend_parameter: &FrontendParameter,
    responses: &Mutex<Vec<Value>>,
    send_data: &Mutex<Vec<BTreeMap<String, String>>>,
    sender: &RequestSender<'_>,
    pool: &Pool<Sqlite>,
    send_parameter: &mut SendParameter,
    origin_destination_points: &OriginDestinationPoints<'_>,
    now_count: u32,
    user: &Option<User>,
    name: Option<&String>,
) {
    //origin_destination_pointsが記載ある場合の条件
    if origin_destination_points.points_length() != 0 {
        let stream = stream::iter(&origin_destination_points.points);
        let _result = stream
            .for_each(|point| async {
                let mut value = send_parameter.content.clone();
                match now_count % 2 {
                    1 => {
                        value.insert(dotenv::var("FROM_ID").unwrap(), point.from.to_string());
                        value.insert(dotenv::var("TO_ID").unwrap(), point.to.to_string());
                        // let res = sender.send(&send_parameter.content).await;
                        let res = sender.send(&value).await;
                        // if let Err(e) = &res.error_for_status() {
                        //     println!("{}:{}", reqwest::StatusCode::BAD_REQUEST, e);
                        // };
                        let res_data: Value =
                            serde_json::from_str(&res.text().await.unwrap()).unwrap();
                        responses.lock().unwrap().push(res_data);
                        //BTreeMapからJsonに変換
                        let json_parameter = json!(&value);

                        //DBにINSERTするために一意のIDを作成する(user_idかUuidを使用する)
                        let id = match name {
                            Some(id) => {
                                let mut id = value.get(id).unwrap().to_string();
                                id.push_str(point.from);
                                id
                            }
                            None => {
                                let mut id = Uuid::new_v4().to_string();
                                id.push_str(point.from);
                                id
                            }
                        };
                        send_data.lock().unwrap().push(value);
                        if let Some(user) = user.clone() {
                            sqlx::query!(
                                "INSERT INTO posts (id, url, content, user_id) VALUES (?, ?, ?, ?)",
                                id,
                                frontend_parameter.send_url,
                                json_parameter,
                                user.id
                            )
                            .execute(pool)
                            .await
                            .unwrap();
                        }
                        // info!("(send)send_parameters:{:?}", value);
                    }
                    _ => {
                        let change_point = point.exchange_point_object();
                        value.insert(
                            dotenv::var("FROM_ID").unwrap(),
                            change_point.from.to_string(),
                        );
                        value.insert(dotenv::var("TO_ID").unwrap(), change_point.to.to_string());
                        // let res = sender.send(&send_parameter.content).await;
                        let res = sender.send(&value).await;
                        // if let Err(e) = &res.error_for_status() {
                        //     println!("{}:{}", reqwest::StatusCode::BAD_REQUEST, e);
                        // };
                        let res_data: Value =
                            serde_json::from_str(&res.text().await.unwrap()).unwrap();
                        responses.lock().unwrap().push(res_data);
                        //BTreeMapからJson(当初は文字列として保存を想定)に変換
                        let json_parameter = json!(&value);
                        //DBにINSERTするために一意のIDを作成する(user_idかUuidを使用する)
                        let id = match name {
                            Some(id) => {
                                let mut id = value.get(id).unwrap().to_string();
                                id.push_str(change_point.from);
                                id
                            }
                            None => {
                                let mut id = Uuid::new_v4().to_string();
                                id.push_str(change_point.from);
                                id
                            }
                        };
                        send_data.lock().unwrap().push(value);
                        if let Some(user) = user.clone() {
                            sqlx::query!(
                                "INSERT INTO posts (id, url, content, user_id) VALUES (?, ?, ?, ?)",
                                id,
                                frontend_parameter.send_url,
                                json_parameter,
                                user.id
                            )
                            .execute(pool)
                            .await
                            .unwrap();
                        }
                        // info!("(send)send_parameters:{:?}", value);
                    }
                }
            })
            .await;
    } else {
        //TODO origin_destination_pointsがない時
        let res = sender.send(&send_parameter.content).await;
        let res_data: Value = serde_json::from_str(&res.text().await.unwrap()).unwrap();
        responses.lock().unwrap().push(res_data);
        let json_parameter = json!(&send_parameter.content);
        let id = match name {
            Some(id) => {
                let id = send_parameter.content.get(id).unwrap();
                id
            }
            None => {
                let uuid = Uuid::new_v4();
                &uuid.to_string()
            }
        };
        send_data
            .lock()
            .unwrap()
            .push(send_parameter.content.clone());
        if let Some(user) = user.clone() {
            sqlx::query!(
                "INSERT INTO posts (id, url, content, user_id) VALUES (?, ?, ?, ?)",
                id,
                frontend_parameter.send_url,
                json_parameter,
                user.id
            )
            .execute(pool)
            .await
            .unwrap();
        }
        info!("(send)send_parameters:{:?}", send_parameter);
    }
    info!("send completed");
}

#[tauri::command(rename_all = "snake_case")]
pub async fn send_fn(frontend_parameter: FrontendParameter, user: Option<User>) -> ResponseDatas {
    println!("send start");
    let content = &frontend_parameter.read_parameters.clone().unwrap().content;
    // let mut send_parameter: BTreeMap<String, String> = serde_json::from_str(content).unwrap();
    let mut send_parameter = SendParameter::new(content);
    let context = UuidContext::new();
    //読み込んだJSONファイルから削除するキーを検索して取り除く
    if let Some(ref delete_keys) = frontend_parameter.del_key_parameters_list {
        send_parameter.search_parameter(delete_keys);
    }
    if let Some(compare_parameters) = &frontend_parameter.compare_parameters {
        let compare_parameter: BTreeMap<String, String> =
            serde_json::from_str(&compare_parameters.content).unwrap();
        //参考にしたJSONファイルと送信パラメータを比較して値を更新するものは更新してキーが足りないものはキーと値を追加する。
        send_parameter.insert_parameter(compare_parameter);
    }
    info!("send_parameter:{:?}", send_parameter);
    let from_points = dotenv::var("FROM_PARAMETERS").unwrap();
    let to_points = dotenv::var("TO_PARAMETERS").unwrap();
    let from_points: Vec<&str> = from_points.split(",").collect();
    let to_points: Vec<&str> = to_points.split(",").collect();
    //各.envファイルに記載の繰り返しのオブジェクトを作成する。
    let origin_destination_points = OriginDestinationPoints::new(&from_points, &to_points);

    info!("origin_destination_points:{:?}", origin_destination_points);

    let responses: Mutex<Vec<Value>> = Mutex::new(vec![]);
    let send_datas: Mutex<Vec<BTreeMap<String, String>>> = Mutex::new(vec![]);
    let sender = RequestSender::new(Client::new(), &frontend_parameter.send_url);
    let pool = db_connect_fn().await;
    //.envに設定したカウントになるまでAPI送信を続ける
    for now_count in 1..=frontend_parameter.repeat_count {
        match &frontend_parameter.unique_id_key_name {
            //unique_idあるない以外変わらないので関数化したほうがいいかも
            Some(name) => {
                let task_id = TaskID::new(&context.context);
                send_parameter
                    .content
                    .insert(name.to_string(), task_id.unique_id);
                send_post(
                    &frontend_parameter,
                    &responses,
                    &send_datas,
                    &sender,
                    pool,
                    &mut send_parameter,
                    &origin_destination_points,
                    now_count,
                    &user,
                    Some(name),
                )
                .await;
            }
            _ => {
                println!("send");
                send_post(
                    &frontend_parameter,
                    &responses,
                    &send_datas,
                    &sender,
                    pool,
                    &mut send_parameter,
                    &origin_destination_points,
                    now_count,
                    &user,
                    None,
                )
                .await;
            }
        }
    }
    ResponseDatas::new(responses, send_datas, frontend_parameter.send_url)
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
        let timestamp = Timestamp::now(context);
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

#[derive(Debug)]
struct RequestSender<'a> {
    client: Client,
    url: &'a str,
}

impl<'a> RequestSender<'a> {
    fn new(client: Client, url: &'a str) -> Self {
        Self { client, url }
    }
    async fn send(&self, send_parameter: &BTreeMap<String, String>) -> Response {
        self.client
            .post(self.url)
            .json(send_parameter)
            .send()
            .await
            .unwrap()
    }
}

#[derive(Debug)]
struct OriginDestinationPoints<'a> {
    points: Vec<OriginDestinationPoint<'a>>,
}

impl<'a> OriginDestinationPoints<'a> {
    fn new(from_points: &'a [&str], to_points: &'a [&str]) -> Self {
        let mut points: Vec<OriginDestinationPoint> = vec![];
        if !from_points.is_empty() && !to_points.is_empty() && from_points.len() == to_points.len()
        {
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

    fn points_length(&self) -> u32 {
        let count: u32 = 0;
        for point in self.points.iter() {
            if !point.from.is_empty() && !point.to.is_empty() {
                return count + 1;
            }
        }
        count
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

    fn exchange_point_object(&self) -> Self {
        Self {
            from: self.to,
            to: self.from,
        }
    }
}
