use chrono::{TimeZone, Utc};
use chrono_tz::Asia::Tokyo;
use log::info;
use serde::Deserialize;
use std::fs::File;
use std::io::Write;

//Javascript側より受け取り時に変換する
#[derive(Debug, Deserialize, Clone)]
pub struct FileObject {
    file_name: String,
    pub content: String,
}

//比較後の全てのパラメータ詳細
#[derive(Debug)]
struct ResultParameters {
    parameters: Vec<ResultParameter>,
}

impl ResultParameters {
    fn new() -> Self {
        Self { parameters: vec![] }
    }

    fn push_difference_parameters(
        &mut self,
        src_parameters: &mut FileParameter,
        trg_parameters: &FileParameter,
        file_name: String,
    ) {
        for src_parameter in src_parameters.parameters.iter_mut() {
            if trg_parameters.parameters.contains(src_parameter) {
                continue;
            }
            let mut content: String = "不明".to_string();
            let difference_key_parameters: Vec<bool> = trg_parameters
                .parameters
                .iter()
                .map(|parameter| parameter.key != src_parameter.key)
                .collect();
            for detail in &difference_key_parameters {
                if *detail {
                    content = "difference parameter is key".to_string();
                }
            }

            let difference_value_parameters: Vec<bool> = trg_parameters
                .parameters
                .iter()
                .map(|parameter| {
                    parameter.key == src_parameter.key && parameter.value != src_parameter.value
                })
                .collect();
            for detail in &difference_value_parameters {
                if *detail {
                    content = "difference parameter is value".to_string();
                }
            }
            let difference_parameter = ResultParameter::new(
                vec![
                    // let difference_parameter = Parameter::new(vec![
                    src_parameter.key.to_string(),
                    src_parameter.value.to_string(),
                ],
                content,
                file_name.clone(),
            );
            self.parameters.push(difference_parameter);
        }
    }
}

//比較後のパラメータ詳細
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
            key: key_value_text.first().unwrap().to_string(),
            value: key_value_text.get(1).unwrap().to_string(),
            content,
            source: filename,
        }
    }
}

//ファイル内のキーと値の全てを持つ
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

    fn push_key_value_parameter(&mut self, content: ImportContent) {
        for content in content.split_content.iter() {
            if !content.starts_with("{") && !content.starts_with("}") {
                let key_value_text: Vec<String> = content
                    .trim()
                    .split(":")
                    .map(|x| x.replace("\"", "").replace(",", "").to_string())
                    .collect();
                let parameter = Parameter::new(key_value_text);
                self.parameters_in(parameter);
            }
        }
    }
}

//JSONパラメータをキーと値で分けて持たせる
#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
struct Parameter {
    key: String,
    value: String,
}

impl Parameter {
    fn new(key_value_text: Vec<String>) -> Self {
        Self {
            key: key_value_text.first().unwrap().to_string(),
            value: key_value_text.get(1).unwrap().to_string(),
        }
    }
}

//API比較対象のファイルデータ読み込み後
#[derive(Debug)]
struct ImportContent {
    split_content: Vec<String>,
}

impl ImportContent {
    fn new(content: &str) -> Self {
        Self {
            split_content: content
                .split("\n")
                .map(|str| str.to_string())
                .collect::<Vec<_>>(),
        }
    }
}

// ファイル出力時に使用する関数
#[warn(dead_code)]
fn _create_new_file(write_record: Vec<String>) {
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
}

#[tauri::command(rename_all = "snake_case")]
pub fn api_check(src_file: FileObject, trg_file: FileObject) -> Vec<String> {
    info!("check start");
    let mut src_parameters = FileParameter::new();
    let mut target_parameters = FileParameter::new();

    let src_content = ImportContent::new(&src_file.content);
    let trg_content = ImportContent::new(&trg_file.content);

    src_parameters.push_key_value_parameter(src_content);
    target_parameters.push_key_value_parameter(trg_content);

    info!("source_parameter:{:?}", src_parameters);
    info!("targets_parameters:{:?}", target_parameters);

    let mut difference_parameters = ResultParameters::new();

    difference_parameters.push_difference_parameters(
        &mut src_parameters,
        &target_parameters,
        src_file.file_name,
    );

    difference_parameters.push_difference_parameters(
        &mut target_parameters,
        &src_parameters,
        trg_file.file_name,
    );

    difference_parameters.parameters.sort();

    info!("difference_parameters:{:?}", difference_parameters);

    let mut write_record: Vec<String> = vec![];

    for difference_parameter in &difference_parameters.parameters {
        write_record.push(format!(
            "{} : {}\ncontent : {}\nfilename : {}\n",
            difference_parameter.key,
            difference_parameter.value.trim(),
            difference_parameter.content,
            difference_parameter.source
        ));
    }

    info!("output completed");

    write_record
}
