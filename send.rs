use anyhow::{Context, Result};
use clap::Args;
use reqwest::{Client, Response};
use std::collections::BTreeMap;
use std::fs::File;
use std::io::BufReader;

#[derive(Args)]
pub struct RequestDetail {
    parameter_file: String,
}

impl RequestDetail {
    pub async fn run(&self) -> Result<()> {
        let res = read_file_post_request(&self.parameter_file).await?;
        println!("{:?}", res);
        Ok(())
    }
}

pub async fn read_file_post_request(file_name: &str) -> Result<Response> {
    let read_json_parameter = read_file(file_name)?;
    println!("{:?}", read_json_parameter);
    let url = dotenv::var("REQUEST_URL")?;
    // let body = get(&url).await.unwrap().text().await;
    let client = Client::new();
    let res = client.post(&url).json(&read_json_parameter).send().await?;
    Ok(res)
}

pub fn read_file(file_name: &str) -> Result<BTreeMap<String, String>> {
    let read_file = File::open(file_name).context("ファイルが正しく読み取れませんでした。")?;
    let reader = BufReader::new(read_file);
    let read_json_parameter: BTreeMap<String, String> = serde_json::from_reader(reader)
        .context("ファイルのデータをJSON形式に変換時に失敗しました。")?;
    Ok(read_json_parameter)
}
