import { Router } from 'express';
import * as controlador from '../controllers/pedidos.controller.js';
import { requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Cualquier cuenta autenticada crea y consulta pedidos (los usuarios solo ven los propios).
router.get('/', controlador.listar);
router.get('/:id', controlador.obtener);
router.post('/', controlador.crear);

// Editar o eliminar pedidos: solo administradores.
router.put('/:id', requireRole('admin'), controlador.actualizar);
router.delete('/:id', requireRole('admin'), controlador.eliminar);

export default router;
