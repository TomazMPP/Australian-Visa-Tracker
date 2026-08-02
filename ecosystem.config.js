module.exports = {
  apps: [
    {
      name: "visa-tracker",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3050",
      env: { NODE_ENV: "production" },
      max_memory_restart: "300M",
      out_file: "logs/pm2-out.log",
      error_file: "logs/pm2-err.log",
      time: true,
    },
  ],
};
