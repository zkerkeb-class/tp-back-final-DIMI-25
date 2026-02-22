import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const customDir = path.join(__dirname, '..', 'assets', 'pokemons', 'custom');

if (!fs.existsSync(customDir)) {
  fs.mkdirSync(customDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, customDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const safe = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`;
    cb(null, safe);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpe?g|png|gif|webp)$/i.test(file.originalname);
    if (allowed) cb(null, true);
    else cb(new Error('Only images (jpg, png, gif, webp) are allowed'));
  },
});

export default upload;
