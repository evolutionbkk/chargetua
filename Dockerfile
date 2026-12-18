# เสิร์ฟไฟล์นิ่งด้วย Caddy · Railway ส่งพอร์ตมาทางตัวแปร PORT
FROM caddy:2.8-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY index.html style.css app.js core.js operators.js stations.js manifest.webmanifest og.png icon-192.png icon-512.png icon-maskable.png apple-touch-icon.png /srv/
