use dotenv;
use log::info;
use std::collections::BTreeMap;
use std::io::Write;
use std::path::PathBuf;
use std::{fs, fs::File};

use serde_json;
use std::path::Path;

//Javascript側より受け取り時に変換する
#[derive(Debug)]
struct FilePath<'a> {
    dir_path: &'a Path,
    all_path: PathBuf,
}

impl FilePath<'_> {
    fn new() -> Self {
        let dir_path = Path::new("./copy_fn/");
        Self {
            dir_path,
            all_path: dir_path.join(dotenv::var("CREATE_FILE_NAME").unwrap()),
        }
    }

    fn create_dir(&self) {
        let path = self.dir_path;
        if let Ok(false) = fs::exists(path) {
            fs::create_dir_all(path).unwrap();
        }
    }
}

// 読み込んだファイルデータのオブジェクト
#[derive(Debug)]
struct FileData {
    content: Vec<String>,
}

impl FileData {
    fn new(content: String) -> Self {
        let file_data = content
            .split("\n")
            .map(|str| str.to_string())
            .collect::<Vec<String>>();
        Self { content: file_data }
    }

    fn create_json_data(&self, json_datas: &mut BTreeMap<String, String>) {
        for line in self.content.iter() {
            println!("{}", line);
            if line.starts_with("{") || line.starts_with("}") {
                continue;
            }
            let replace_line_text = line.trim().replace("\"", "");
            let key_value_words: Vec<&str> = replace_line_text.split(":").collect();

            json_datas.insert(
                key_value_words.first().unwrap().trim().to_string(),
                key_value_words.get(1).unwrap().trim().to_string(),
            );
        }
    }
}

#[tauri::command(rename_all = "snake_case")]
pub fn copy_fn(content: String) {
    info!("copy start");
    let path = FilePath::new();
    path.create_dir();
    info!("created dir");
    let mut new_file = File::create(&path.all_path).unwrap();
    let mut json_words_map: BTreeMap<String, String> = BTreeMap::new();
    let file_data = FileData::new(content);

    file_data.create_json_data(&mut json_words_map);

    let json_key_value = serde_json::to_string_pretty(&json_words_map).unwrap();

    info!("JSON_DATA:{:?}", json_key_value);

    let result = write!(new_file, "{}", json_key_value);

    match result {
        Ok(_) => println!("created JSONFILE, path: {:?}", &path.all_path),
        Err(_) => println!("File creation failed."),
    }

    info!("copy completed");
}
