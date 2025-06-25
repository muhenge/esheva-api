// ecosystem.config.js
module.exports = {
  apps: [{
    name: "esheva-api",
    script: "dist/main.js",
    instances: "max",
    exec_mode: "cluster",
    autorestart: true,
    watch: false,
    max_memory_restart: "1G",
    env: {
      NODE_ENV: "production",
      PORT: 8090
    },
    env_development: {
      NODE_ENV: "development",
      PORT: 8090
    }
  }]
};
