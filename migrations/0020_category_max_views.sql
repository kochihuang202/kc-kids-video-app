-- Add max_views_per_video to categories table.
-- When set to a positive integer (e.g. 2), each video in this category locks automatically after being watched N times per child.
ALTER TABLE categories
ADD COLUMN max_views_per_video INTEGER DEFAULT NULL
CHECK (max_views_per_video IS NULL OR max_views_per_video >= 1);
