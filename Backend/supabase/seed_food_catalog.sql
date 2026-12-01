-- ============================================================================
-- Sin K'ak' - Datos iniciales del catálogo de alimentos (USDA FoodKeeper)
-- Script idempotente: puede ejecutarse varias veces sin duplicar registros.
-- ============================================================================

insert into public.food_catalog (
  slug, name, category, refrigerator_days, freezer_days,
  outage_safe_hours_fridge, outage_safe_hours_freezer,
  default_priority, tip, image_url, source_name
)
values
  ('leche', 'Leche entera o deslactosada', 'Lácteos', 14, 90, 4, 24, 'alta',
   'Revisar primero si el apagón supera 4 horas.',
   'https://www.themealdb.com/images/ingredients/Milk-Small.png', 'USDA FoodKeeper'),
  ('yogur', 'Yogur natural o griego', 'Lácteos', 21, 60, 4, 24, 'alta',
   'Mantener refrigerado; desechar si presenta olor ácido anormal o separación excesiva.',
   'https://www.themealdb.com/images/ingredients/Yogurt-Small.png', 'USDA FoodKeeper'),
  ('queso', 'Queso fresco, panela u Oaxaca', 'Lácteos', 14, 60, 4, 24, 'alta',
   'Los quesos blandos pierden cadena de frío más rápido que los maduros.',
   'https://www.themealdb.com/images/ingredients/Cheese-Small.png', 'USDA FoodKeeper'),
  ('pollo', 'Pollo crudo', 'Carnes', 3, 270, 4, 24, 'alta',
   'Muy sensible a cambios de temperatura; prioridad máxima en apagón.',
   'https://www.themealdb.com/images/ingredients/Chicken-Small.png', 'USDA FoodKeeper'),
  ('res', 'Carne de res / bistec crudo', 'Carnes', 5, 180, 4, 24, 'alta',
   'Revisar olor y textura si pasó más de 4 horas sin refrigeración.',
   'https://www.themealdb.com/images/ingredients/Beef-Small.png', 'USDA FoodKeeper'),
  ('pescado', 'Pescado o marisco fresco', 'Carnes', 2, 120, 4, 24, 'alta',
   'Altamente perecedero; consumir o congelar pronto.',
   'https://www.themealdb.com/images/ingredients/Salmon-Small.png', 'USDA FoodKeeper'),
  ('jamon', 'Jamón o embutidos', 'Embutidos', 14, 60, 4, 24, 'alta',
   'Desechar si se siente viscoso o cambia de olor.',
   'https://www.themealdb.com/images/ingredients/Ham-Small.png', 'USDA FoodKeeper'),
  ('huevo', 'Huevos frescos con cáscara', 'Básicos', 30, 0, 6, 24, 'media',
   'No congelar con cáscara; conservar en zona interior del refrigerador.',
   'https://www.themealdb.com/images/ingredients/Egg-Small.png', 'USDA FoodKeeper'),
  ('guisado', 'Comida preparada / guisado cocido', 'Preparados', 5, 90, 4, 24, 'alta',
   'Los platillos cocinados requieren revisión prioritaria tras un apagón.',
   'https://www.themealdb.com/images/ingredients/Chicken%20Stock-Small.png', 'USDA FoodKeeper'),
  ('mantequilla', 'Mantequilla', 'Lácteos', 60, 180, 8, 24, 'baja',
   'Resiste mejor variaciones breves de temperatura que la leche o queso fresco.',
   'https://www.themealdb.com/images/ingredients/Butter-Small.png', 'USDA FoodKeeper'),
  ('verduras', 'Verduras frescas (lechuga, jitomate, zanahoria)', 'Frutas y verduras', 14, 180, 8, 24, 'baja',
   'Las verduras enteras toleran mejor los apagones que las ya cortadas.',
   'https://www.themealdb.com/images/ingredients/Tomatoes-Small.png', 'USDA FoodKeeper'),
  ('fruta', 'Fruta picada o madura', 'Frutas y verduras', 7, 180, 6, 24, 'media',
   'La fruta ya cortada requiere refrigeración constante.',
   'https://www.themealdb.com/images/ingredients/Strawberries-Small.png', 'USDA FoodKeeper')
on conflict (slug) do nothing;
