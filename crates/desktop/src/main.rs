// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod config;
mod desktop;
mod installer;
mod jobs;
mod parse;
mod scoop;
mod settings;

use desktop::Core;

fn main() {
    desktop::run();
}
