// server.js
import express from "express";
import Docker from "dockerode";
import cors from "cors";
import crypto from "crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import bodyParser from "body-parser";
import multer from "multer";
import path from "path";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(cors());
app.use(bodyParser.json());

// ✅ Serve uploaded images
app.use("/uploads", express.static("uploads"));

const docker = new Docker();

function randomId() {
  return Date.now().toString(36) + "-" + crypto.randomBytes(4).toString("hex");
}

// --- SANITIZER ---
function sanitizeRawCode(code) {
  if (typeof code !== "string") return "";
  return code
    .split("\n")
    .map(line => line.replace(/^\s*\d+\s*\|\s*/, ""))
    .join("\n")
    .replace(/[\u200B-\u200F\uFEFF\u00A0]/g, " ")
    .trim();
}

// --- CODE EXECUTION ENDPOINT ---
app.post("/run", async (req, res) => {
  const { language = "javascript", code = "", input = "" } = req.body;
  const sanitizedCode = sanitizeRawCode(code);
  const id = randomId();

  const codeB64 = Buffer.from(sanitizedCode, "utf8").toString("base64");
  const inputB64 = Buffer.from(input || "", "utf8").toString("base64");

  let image, cmd;

  try {
    switch (language.toLowerCase()) {
      case "c":
        image = "gcc:latest";
        cmd = [
          "sh",
          "-lc",
          `echo '${codeB64}' | base64 -d > /tmp/${id}.c && gcc /tmp/${id}.c -o /tmp/${id} 2> /tmp/${id}.compile_err || true && ([ -s /tmp/${id}.compile_err ] && cat /tmp/${id}.compile_err >&2 || (echo '${inputB64}' | base64 -d | /tmp/${id}))`
        ];
        break;
      case "cpp":
      case "c++":
        image = "gcc:latest";
        cmd = [
          "sh",
          "-lc",
          `echo '${codeB64}' | base64 -d > /tmp/${id}.cpp && g++ /tmp/${id}.cpp -o /tmp/${id} 2> /tmp/${id}.compile_err || true && ([ -s /tmp/${id}.compile_err ] && cat /tmp/${id}.compile_err >&2 || (echo '${inputB64}' | base64 -d | /tmp/${id}))`
        ];
        break;
      case "java":
        image = "openjdk:17";
        cmd = [
          "sh",
          "-lc",
          `echo '${codeB64}' | base64 -d > /tmp/${id}.java && javac /tmp/${id}.java 2> /tmp/${id}.compile_err || true && ([ -s /tmp/${id}.compile_err ] && cat /tmp/${id}.compile_err >&2 || (echo '${inputB64}' | base64 -d | java -cp /tmp ${id}))`
        ];
        break;
      case "python":
      case "py":
        image = "python:3.10";
        cmd = [
          "sh",
          "-lc",
          `echo '${codeB64}' | base64 -d > /tmp/${id}.py && echo '${inputB64}' | base64 -d | python3 /tmp/${id}.py`
        ];
        break;
      case "javascript":
      case "js":
        image = "node:20";
        cmd = [
          "sh",
          "-lc",
          `echo '${codeB64}' | base64 -d > /tmp/${id}.js && echo '${inputB64}' | base64 -d | node /tmp/${id}.js`
        ];
        break;
      default:
        return res.json({ error: "Language not supported yet" });
    }

    const container = await docker.createContainer({
      Image: image,
      Cmd: cmd,
      Tty: false,
      OpenStdin: false,
      AttachStdout: true,
      AttachStderr: true,
    });

    await container.start();
    await container.wait();

    const stdoutBuf = await container.logs({ stdout: true, stderr: false });
    const stderrBuf = await container.logs({ stdout: false, stderr: true });

    const stdout = Buffer.from(stdoutBuf || []).toString("utf8").replace(/[^\x20-\x7E\n\r\t]/g, "");
    const stderr = Buffer.from(stderrBuf || []).toString("utf8").replace(/[^\x20-\x7E\n\r\t]/g, "");

    await container.remove({ force: true });

    res.json({ stdout: stdout.trim(), stderr: stderr.trim() });
  } catch (err) {
    res.json({ error: String(err.message || err) });
  }
});

// --- DATABASE SETUP ---
mongoose.connect("mongodb://127.0.0.1:27017/codeplayAuth")
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err));

// --- USER SCHEMA ---
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  primaryLanguage: { type: String, default: "None Set" },
  avatar: { type: String, default: "" },
  runs: { type: Number, default: 0 }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

// --- AUTH MIDDLEWARE ---
function authenticateToken(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  jwt.verify(token, "secret123", (err, decoded) => {
    if (err) return res.status(401).json({ message: "Invalid token" });
    req.user = decoded;
    next();
  });
}

// --- SIGNUP ---
app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.json({ success: false, message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    res.json({ success: true, message: "Account created successfully!" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// --- LOGIN ---
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.json({ success: false, message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.json({ success: false, message: "Invalid password" });

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      "secret123",
      { expiresIn: "1h" }
    );

    // res.json({
    //   success: true,
    //   message: "",
    //   token,
    //   user: {
    //     name: user.name,
    //     email: user.email,
    //     avatar: user.avatar,
    //     primaryLanguage: user.primaryLanguage
    //   }
    // });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// --- GET PROFILE ---
app.get("/api/profile", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// --- UPDATE PROFILE (name, language, password) ---
app.post("/api/profile/update", authenticateToken, async (req, res) => {
  try {
    const { name, primaryLanguage, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name) user.name = name;
    if (primaryLanguage) user.primaryLanguage = primaryLanguage;

    if (currentPassword && newPassword) {
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) return res.status(400).json({ message: "Incorrect current password" });
      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();
    res.json({ success: true, message: "Profile updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// --- UPLOAD AVATAR ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueName + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

app.post("/api/profile/upload-avatar", authenticateToken, upload.single("avatar"), async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.avatar = `/uploads/${req.file.filename}`;
    await user.save();

    res.json({ success: true, avatar: user.avatar });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// --- START SERVER ---
app.listen(3000, () => console.log("✅ Compiler backend running on http://localhost:3000"));
