CREATE TABLE IF NOT EXISTS disenos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  estilo TEXT NOT NULL,
  colores TEXT NOT NULL,
  precio_base REAL NOT NULL CHECK (precio_base > 0),
  estado TEXT NOT NULL CHECK (estado IN ('activo', 'inactivo')) DEFAULT 'activo',
  creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente TEXT NOT NULL,
  diseno_id INTEGER NOT NULL,
  talla TEXT NOT NULL,
  fecha TEXT NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('pendiente', 'en_proceso', 'completado', 'cancelado')) DEFAULT 'pendiente',
  creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id TEXT,
  FOREIGN KEY (diseno_id) REFERENCES disenos(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_pedidos_diseno_id ON pedidos(diseno_id);
