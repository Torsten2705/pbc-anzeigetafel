FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html sw.js manifest.webmanifest logo.png /usr/share/nginx/html/
COPY fonts/ /usr/share/nginx/html/fonts/
COPY icons/ /usr/share/nginx/html/icons/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/health || exit 1
