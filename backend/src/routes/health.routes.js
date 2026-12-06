import { Router } from 'express';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    estado: 'correcto',
    mensaje: 'La API de Personalización de Sneakers está activa.'
  });
});

export default router;
