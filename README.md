# Kick Downloader

Descarga videos y streams de Kick.com directamente desde tu navegador.

## Características

- Descarga directa al navegador (tú eliges dónde guardar)
- Selección de calidad (mejor, 1080p, 720p, 480p)
- Opción de solo audio (MP3)
- Cortar videos por duración (descargar solo los primeros X minutos)
- Interfaz web simple y moderna

## Requisitos

- [Node.js](https://nodejs.org/) (v16 o superior)
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) instalado y en el PATH
- [FFmpeg](https://ffmpeg.org/) (incluido en el proyecto o instalado en el sistema)

### Instalar yt-dlp en Windows

```bash
winget install yt-dlp
```

### Obtener FFmpeg (necesario para cortar videos)

```bash
pip install imageio-ffmpeg
```

Luego copia el ejecutable a la carpeta del proyecto:

```bash
python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"
# Copia el archivo mostrado a la carpeta del proyecto como ffmpeg.exe
```

O descarga manualmente desde https://ffmpeg.org/download.html

## Instalación

```bash
git clone https://github.com/tu-usuario/kick-downloader.git
cd kick-downloader
npm install
```

## Uso

1. Inicia el servidor:

```bash
npm start
```

2. Abre http://localhost:3000 en tu navegador

3. Pega la URL del video de Kick, selecciona la calidad y duración, y haz clic en "Descargar"

4. El navegador te preguntará dónde guardar el archivo

## Estructura del proyecto

```
kick-downloader/
├── server.js          # Servidor Express
├── public/
│   └── index.html     # Interfaz web
├── ffmpeg.exe         # FFmpeg para cortar videos
├── package.json
└── README.md
```

## Notas

- Videos muy largos pueden tardar en iniciar la descarga
- Para streams largos, se recomienda usar la opción de duración para descargar por partes
- La calidad 720p es recomendada para un buen balance entre calidad y velocidad

## Licencia

MIT
