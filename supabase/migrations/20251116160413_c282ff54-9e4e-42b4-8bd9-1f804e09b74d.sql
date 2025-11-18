-- Add new fields to books table for online book data
ALTER TABLE public.books
ADD COLUMN isbn TEXT,
ADD COLUMN cover_url TEXT,
ADD COLUMN published_year INTEGER;