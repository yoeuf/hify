fn main() {
    println!("{}", bcrypt::hash("1921", bcrypt::DEFAULT_COST).unwrap());
}
