use bcrypt::{hash, DEFAULT_COST};

fn main() {
    let password = "1921";
    let hashed = hash(password, DEFAULT_COST).unwrap();
    println!("{}", hashed);
}
