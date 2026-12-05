-- Launch reference data: cities (decision D6) and categories.
-- Admins can add or deactivate rows later; this only sets the starting list.

insert into public.cities (name, state, slug, sort_order) values
  ('Chennai', 'Tamil Nadu', 'chennai', 10),
  ('Coimbatore', 'Tamil Nadu', 'coimbatore', 20),
  ('Madurai', 'Tamil Nadu', 'madurai', 30),
  ('Bengaluru', 'Karnataka', 'bengaluru', 40),
  ('Hyderabad', 'Telangana', 'hyderabad', 50),
  ('Kochi', 'Kerala', 'kochi', 60),
  ('Mumbai', 'Maharashtra', 'mumbai', 70),
  ('Pune', 'Maharashtra', 'pune', 80),
  ('Delhi NCR', 'Delhi', 'delhi-ncr', 90),
  ('Kolkata', 'West Bengal', 'kolkata', 100),
  ('Ahmedabad', 'Gujarat', 'ahmedabad', 110),
  ('Jaipur', 'Rajasthan', 'jaipur', 120)
on conflict (slug) do nothing;

insert into public.categories (name, slug, icon, sort_order) values
  ('Photographers', 'photographers', 'camera', 10),
  ('Makeup artists', 'makeup-artists', 'brush', 20),
  ('Mehndi artists', 'mehndi-artists', 'hand', 30),
  ('Hair stylists', 'hair-stylists', 'scissors', 40),
  ('Nail artists', 'nail-artists', 'sparkles', 50),
  ('Personal stylists', 'personal-stylists', 'shirt', 60),
  ('Muralists', 'muralists', 'palette', 70),
  ('Wall artists', 'wall-artists', 'paint-roller', 80),
  ('Wedding planners', 'wedding-planners', 'heart', 90),
  ('Event decorators', 'event-decorators', 'party-popper', 100)
on conflict (slug) do nothing;
