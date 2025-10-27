import { exec } from "child_process";

export function runInDocker(languageConfig, filename, codePath) {
  return new Promise((resolve, reject) => {
    const dockerCmd = `
      docker run --rm \
      -v ${codePath}:/app \
      -w /app \
      --cpus=1 --memory=256m --network=none \
      ${languageConfig.image} \
      ${languageConfig.run(filename)}
    `;

    exec(dockerCmd, { timeout: 5000 }, (err, stdout, stderr) => {
      if (err) {
        return resolve({ error: stderr || err.message });
      }
      resolve({ output: stdout });
    });
  });
}
