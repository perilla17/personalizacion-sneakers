import { Router } from 'express';
import * as controlador from '../controllers/disenos.controller.js';
import { requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Consulta: cualquier cuenta autenticada (los usuarios solo ven diseños activos).
router.get('/', controlador.listar);
router.get('/:id', controlador.obtener);

// Gestión del catálogo: solo administradores.
router.post('/', requireRole('admin'), controlador.crear);
router.put('/:id', requireRole('admin'), controlador.actualizar);
router.delete('/:id', requireRole('admin'), controlador.eliminar);

export default router;
