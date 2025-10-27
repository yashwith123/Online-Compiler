export const languages = {
  "javascript": {
    ext: "js",
    image: "node:18",
    run: (filename) => `node ${filename}`
  },
  "python": {
    ext: "py",
    image: "python:3.10",
    run: (filename) => `python ${filename}`
  },
  "java": {
    ext: "java",
    image: "openjdk:17",
    run: (filename) => `sh -c "javac ${filename} && java Main"`
  },
  "c": {
    ext: "c",
    image: "gcc",
    run: (filename) => `sh -c "gcc ${filename} -o prog && ./prog"`
  },
  "c++": {
    ext: "cpp",
    image: "gcc",
    run: (filename) => `sh -c "g++ ${filename} -o prog && ./prog"`
  },
  "c#": {
    ext: "cs",
    image: "mcr.microsoft.com/dotnet/sdk:6.0",
    run: (filename) => `dotnet-script ${filename}`
  },
  "go": {
    ext: "go",
    image: "golang:1.20",
    run: (filename) => `go run ${filename}`
  },
  "rust": {
    ext: "rs",
    image: "rust:1.70",
    run: (filename) => `rustc ${filename} -o prog && ./prog`
  },
  "php": {
    ext: "php",
    image: "php:8.1-cli",
    run: (filename) => `php ${filename}`
  },
  "ruby": {
    ext: "rb",
    image: "ruby:3.1",
    run: (filename) => `ruby ${filename}`
  },
  "kotlin": {
    ext: "kt",
    image: "openjdk:17",
    run: (filename) => `kotlinc ${filename} -include-runtime -d prog.jar && java -jar prog.jar`
  },
  "html": {
    ext: "html",
    image: "node:18",
    run: (filename) => `cat ${filename}` // just returns HTML content
  }
};
