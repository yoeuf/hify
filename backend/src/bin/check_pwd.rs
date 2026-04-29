use bcrypt::verify;

fn main() {
    let hash = "$2b$12$dwcYNw4xz7uOm.lJv2vh.uQSOl/3XLCm5Nqf891NVNKgVHv2uUvom";
    let password = "1921";
    println!("Match: {}", verify(password, hash).unwrap());
}
