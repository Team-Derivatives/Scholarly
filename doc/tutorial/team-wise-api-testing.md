**VS Code REST Client + GitHub** দিয়ে একটি ৬ জনের টিম প্রজেক্টে শুরু থেকে শেষ পর্যন্ত API টেস্টিং করার সম্পূর্ণ ও প্র্যাকটিক্যাল টিউটোরিয়াল নিচে দেওয়া হলো:

---

### ধাপ ১: এক্সটেনশন ইনস্টল (টিমের ৬ জনই করবে)

1. VS Code ওপেন করে **`Ctrl + Shift + X`** চাপো।
2. **`REST Client`** (লেখক: *Huachao Mao*) সার্চ করে **Install** করো।

---

### ধাপ ২: প্রজেক্টে ফোল্ডার ও ফাইল স্ট্রাকচার তৈরি

টিমের যেকোনো একজন (লিডার বা ব্যাকএন্ড ডেভ) প্রজেক্টের রুট বা `backend/` ফোল্ডারের ভেতর এই স্ট্রাকচারটি তৈরি করবে:

```text
backend/
├── .vscode/
│   └── settings.json      # সবার জন্য কমন Environment Variable
├── api-testing/
│   ├── auth.http          # Login, Register, Logout
│   ├── users.http         # Profile, Update, Delete
│   ├── courses.http       # Courses CRUD
│   └── payments.http      # Payment APIs
├── src/
└── package.json

```

---

### ধাপ ৩: Environment Variable সেটআপ (সবচেয়ে জরুরি)

যাতে প্রতিটি ফাইলে বারবার `http://localhost:5000/api/v1` লিখতে না হয়, তাই `.vscode/settings.json` ফাইলে নিচের কোডটি দাও:

```json
{
  "rest-client.environmentVariables": {
    "local": {
      "baseUrl": "http://localhost:5000/api/v1",
      "token": ""
    },
    "production": {
      "baseUrl": "https://your-live-api.com/api/v1",
      "token": ""
    }
  }
}

```

> **কীভাবে বদলাবে?** VS Code-এর নিচে ডানদিকে কোণায় `No Environment` (বা `local`) লেখা থাকবে—ওখানে ক্লিক করেই যেকোনো সময় `local` বা `production`-এ সুইচ করা যাবে।

---

### ধাপ ৪: `.http` ফাইলে রিকোয়েস্ট লেখা (উদাহরণসহ)

প্রতিটি রিকোয়েস্টকে **`###`** দিয়ে আলাদা করতে হয়। `api-testing/auth.http` ফাইলে এভাবে লেখো:

```http
### 1. Register User
POST {{baseUrl}}/auth/register
Content-Type: application/json

{
  "name": "Fahim",
  "email": "fahim@example.com",
  "password": "password123"
}

### 2. Login (Response Chaining - টোকেন অটোমেটিক সেভ হবে)
# @name login
POST {{baseUrl}}/auth/login
Content-Type: application/json

{
  "email": "fahim@example.com",
  "password": "password123"
}

### 3. Get My Profile (উপরের Login থেকে অটো টোকেন নিয়ে)
@authToken = {{login.response.body.accessToken}}
GET {{baseUrl}}/users/me
Authorization: Bearer {{authToken}}

### 4. Update User (PATCH)
PATCH {{baseUrl}}/users/me
Content-Type: application/json
Authorization: Bearer {{authToken}}

{
  "name": "Fahim Updated"
}

### 5. Delete User (DELETE)
DELETE {{baseUrl}}/users/123
Authorization: Bearer {{authToken}}

```

*(নোট: লগইন API-এর রেসপন্সে টোকেন যদি `data.token`-এর ভেতরে থাকে, তবে `{{login.response.body.data.token}}` লিখবে।)*

---

### ধাপ ৫: রিকোয়েস্ট রান করা

1. `.http` ফাইলটি ওপেন করলেই প্রতিটি `GET` / `POST` / `PATCH` / `DELETE` লাইনের ঠিক উপরে **`Send Request`** নামে একটা ছোট বাটন দেখতে পাবে।
2. ওখানে ক্লিক করলে (বা **`Ctrl + Alt + R`** চাপলে) ডানপাশে নতুন ট্যাবে **Status Code, Headers এবং JSON Response** চলে আসবে।

---

### ধাপ ৬: GitHub-এ পুশ ও ৬ জনের টিম ওয়ার্কফ্লো

1. **প্রথমবার পুশ করা:**
```bash
git add .vscode/settings.json api-testing/
git commit -m "chore: add shared REST Client API tests"
git push origin dev

```


2. **বাকি ৫ জন যা করবে:**
* নিজের কম্পিউটারে **`git pull origin dev`** দেবে।
* `api-testing/` ফোল্ডারের ফাইলগুলো খুলবে এবং সরাসরি **Send Request** দিয়ে টেস্ট করবে।


3. **নতুন API বানালে:**
* যে মেম্বার নতুন কোনো ফিচার বা API বানাবে, সে নিজের **feature branch**-এ কোডের সাথেই সংশ্লিষ্ট `.http` ফাইলে নতুন রিকোয়েস্টটি অ্যাড করে **Pull Request (PR)** দেবে।
* PR মার্জ হয়ে গেলে বাকিরা `git pull` করলেই নতুন API টেস্ট করার জন্য রেডি পাবে।



---

### সিকিউরিটি ও Merge Conflict এড়ানোর ৩টি টিপস

* **কখনো আসল Password / Secret Key GitHub-এ পুশ করো না:** ডামি টেস্ট ইমেইল-পাসওয়ার্ড ব্যবহার করো। কোনো আসল টোকেন বা API Key লাগলে `.vscode/settings.json` ফাইলের বদলে লোকাল `$dotenv` ফাইল ব্যবহার করো (যা `.gitignore`-এ থাকবে)।
* **মডিউল অনুযায়ী আলাদা ফাইল:** সব API একটা ফাইলে না রেখে `auth.http`, `users.http`, `courses.http` এভাবে আলাদা রাখো, যাতে দুজন একসাথে কাজ করলেও কনফ্লিক্ট না হয়।
* **টেস্টের পর সেভ করো না:** যদি সাময়িকভাবে কোনো টোকেন বা ডেটা ফাইলে বসিয়ে টেস্ট করো, তাহলে কাজ শেষে সেভ না করে আগের অবস্থায় ফিরিয়ে রেখো (`git checkout -- api-testing/`), যাতে `git status` সবসময় ক্লিন থাকে।