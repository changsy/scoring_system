FROM nginx:1.27-alpine

COPY public/ /usr/share/nginx/html/public/
COPY src/ /usr/share/nginx/html/src/
COPY assets/ /usr/share/nginx/html/assets/
COPY index.html /usr/share/nginx/html/index.html

EXPOSE 4173

COPY nginx.conf /etc/nginx/conf.d/default.conf
