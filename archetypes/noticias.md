---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
date: {{ .Date }}
description: ""
featured_image: ""   # ej. "img/noticias/mi-foto.jpg" (archivo en static/img/noticias/)
categories: ["Noticias"]
tags: []
author: ""
math: false          # true para escribir ecuaciones LaTeX con $...$ y $$...$$
draft: true
---
