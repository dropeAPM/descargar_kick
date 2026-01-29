const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// FFmpeg path
const FFMPEG_PATH = path.join(__dirname, 'ffmpeg.exe');

app.use(express.json());
app.use(express.static('public'));

// Convertir duración a formato HH:MM:SS
function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`;
}

// Descarga directa al navegador (streaming)
app.get('/download-stream', async (req, res) => {
    const { url, quality, duration } = req.query;
    
    if (!url || !url.includes('kick.com')) {
        return res.status(400).send('URL inválida');
    }

    console.log(`\n[STREAM] Nueva descarga directa`);
    console.log(`[STREAM] URL: ${url}`);
    console.log(`[STREAM] Calidad: ${quality || 'mejor'}`);
    console.log(`[STREAM] Duración: ${duration ? duration + ' min' : 'completo'}`);

    // Primero obtener info del video para el nombre del archivo
    const infoArgs = ['--print', 'title', '--print', 'ext', '--no-playlist', url];
    
    let title = 'kick_video';
    let ext = 'mp4';
    
    try {
        const info = await new Promise((resolve, reject) => {
            const proc = spawn('yt-dlp', infoArgs);
            let output = '';
            proc.stdout.on('data', d => output += d.toString());
            proc.stderr.on('data', d => console.log('[INFO]', d.toString()));
            proc.on('close', code => {
                if (code === 0) {
                    const lines = output.trim().split('\n');
                    resolve({ title: lines[0] || 'kick_video', ext: lines[1] || 'mp4' });
                } else {
                    resolve({ title: 'kick_video', ext: 'mp4' });
                }
            });
            proc.on('error', () => resolve({ title: 'kick_video', ext: 'mp4' }));
        });
        title = info.title.replace(/[<>:"/\\|?*]/g, '_').substring(0, 100);
        ext = info.ext;
    } catch (e) {
        console.log('[INFO] Error obteniendo info:', e.message);
    }

    // Formato de calidad
    let format = 'bestvideo+bestaudio/best';
    if (quality === '1080') format = 'bestvideo[height<=1080]+bestaudio/best[height<=1080]';
    if (quality === '720') format = 'bestvideo[height<=720]+bestaudio/best[height<=720]';
    if (quality === '480') format = 'bestvideo[height<=480]+bestaudio/best[height<=480]';
    if (quality === 'audio') format = 'bestaudio';

    const args = [
        '-f', format,
        '--no-playlist',
        '--ffmpeg-location', FFMPEG_PATH,
        '--merge-output-format', 'mp4',
        '-o', '-'  // Output a stdout
    ];

    // Agregar duración si se especifica
    if (duration && parseInt(duration) > 0) {
        const endTime = formatDuration(parseInt(duration));
        args.push('--download-sections', `*00:00:00-${endTime}`);
        args.push('--force-keyframes-at-cuts');
        console.log(`[STREAM] Cortando a ${duration} minutos`);
    }

    if (quality === 'audio') {
        args.push('-x', '--audio-format', 'mp3');
        ext = 'mp3';
    }

    args.push(url);

    // Headers para forzar descarga
    const fileName = `${title}.${ext === 'mp4' ? 'mp4' : ext}`;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Transfer-Encoding', 'chunked');

    console.log(`[STREAM] Iniciando streaming: ${fileName}`);
    console.log(`[STREAM] Args: yt-dlp ${args.join(' ')}`);

    const proc = spawn('yt-dlp', args);
    
    let bytesWritten = 0;
    
    proc.stdout.on('data', (chunk) => {
        bytesWritten += chunk.length;
        res.write(chunk);
        // Log cada 10MB
        if (bytesWritten % (10 * 1024 * 1024) < chunk.length) {
            console.log(`[STREAM] ${(bytesWritten / 1024 / 1024).toFixed(1)} MB enviados`);
        }
    });

    proc.stderr.on('data', (data) => {
        const line = data.toString();
        if (line.includes('%')) {
            process.stdout.write(`\r[STREAM] ${line.trim().substring(0, 60)}`);
        } else if (line.includes('ERROR')) {
            console.log(`\n[STREAM] ERROR: ${line}`);
        }
    });

    proc.on('close', (code) => {
        console.log(`\n[STREAM] Finalizado. Código: ${code}, Total: ${(bytesWritten / 1024 / 1024).toFixed(1)} MB`);
        res.end();
    });

    proc.on('error', (err) => {
        console.log(`[STREAM] Error: ${err.message}`);
        if (!res.headersSent) {
            res.status(500).send('Error en la descarga');
        } else {
            res.end();
        }
    });

    // Si el cliente cancela
    req.on('close', () => {
        if (!proc.killed) {
            console.log(`\n[STREAM] Cliente desconectado, cancelando...`);
            proc.kill('SIGTERM');
        }
    });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
    console.log('\n========================================');
    console.log('      KICK DOWNLOADER v3.0');
    console.log('      (Descarga directa al navegador)');
    console.log('========================================');
    console.log(`\n   URL: http://localhost:${PORT}`);
    console.log(`   FFmpeg: ${fs.existsSync(FFMPEG_PATH) ? 'OK' : 'NO ENCONTRADO'}\n`);
});
