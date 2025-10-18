use anyhow::{Context, Result};
use clap::Args;

use dotenv;
use serde_json;
use std::collections::BTreeMap;
use std::fs;
use std::fs::File;
use std::io::{BufRead, BufReader, Write};
use std::path::Path;

#[derive(Args)]
pub struct CopyFile {
    target_file: String,
}

impl CopyFile {
    pub fn run(&self) -> Result<()> {
        let target_file = File::open(&self.target_file)
            .context("コピー対象のファイル名をコマンドに入力してください。")?;
        let reader = BufReader::new(target_file);
        let create_json_file_name = dotenv::var("CREATE_FILE_NAME")
            .context(".envのCREATE_FILE_NAMEに作成したいJSONファイル名を入力してください。")?;
        let create_file_path = Path::new("D:/tmp/JSON/");
        if let Ok(false) = fs::exists(&create_file_path) {
            fs::create_dir_all(&create_file_path)?;
        }
        let create_json_file_name = create_file_path.join(&create_json_file_name);
        let mut new_file =
            File::create(&create_json_file_name).context("JSONファイルの作成に失敗しました")?;
        let mut json_words_map: BTreeMap<String, String> = BTreeMap::new();
        for line in reader.lines() {
            let line_text = line.context("ファイルが正しく読み取れませんでした。")?;
            if line_text.starts_with("{") || line_text.starts_with("}") {
                continue;
            }
            let replace_line_text = line_text.trim().replace("\"", "");
            let key_value_words: Vec<&str> = replace_line_text.split(":").collect();

            json_words_map.insert(
                key_value_words.get(0).unwrap().trim().to_string(),
                key_value_words.get(1).unwrap().trim().to_string(),
            );
        }

        let json_key_value = serde_json::to_string_pretty(&json_words_map)?;

        let result = write!(new_file, "{}", json_key_value);

        match result {
            Ok(_) => println!("JSONコピー完了"),
            Err(_) => println!("エラー"),
        }
        Ok(())
    }
}
