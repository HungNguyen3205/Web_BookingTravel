-- The printed flyer (S-TOURS, the owner's brand) of each tour, Vietnamese and English. Paths name the photo by the hash of
-- the original file, so uploading the same files to the media library (Admin → Kho ảnh & video) makes them appear;
-- the tour page shows a flyer only once its photo exists. A flyer already chosen in the admin is kept.
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/94433b264608d285/to-roi-bana-vi.webp","en":"/media/8cf127ca2e09786b/to-roi-bana-en.webp"}'::jsonb) WHERE "id" = 'bana' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/2c364731ac39be96/to-roi-than-tai-hot-springs-vi.webp","en":"/media/2f450465cf35eb03/to-roi-than-tai-hot-springs-en.webp"}'::jsonb) WHERE "id" = 'than-tai-hot-springs' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/43713de6f3403571/to-roi-hue-vi.webp","en":"/media/2604c82a57187326/to-roi-hue-en.webp"}'::jsonb) WHERE "id" = 'hue' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/2f5c27ed6227c8cb/to-roi-cham-island-vi.webp","en":"/media/747f4f78c7e26719/to-roi-cham-island-en.webp"}'::jsonb) WHERE "id" = 'cham-island' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/6fdcc5a1189664d5/to-roi-marble-mountains-hoi-an-vi.webp","en":"/media/61e93827071f3bb8/to-roi-marble-mountains-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'marble-mountains-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/9770d16213a7b971/to-roi-bay-mau-coconut-forest-vi.webp","en":"/media/27063dc4b053f295/to-roi-bay-mau-coconut-forest-en.webp"}'::jsonb) WHERE "id" = 'bay-mau-coconut-forest' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/3819b14df58e7102/to-roi-vinwonders-nam-hoi-an-vi.webp","en":"/media/9942f9c42398c73a/to-roi-vinwonders-nam-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'vinwonders-nam-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/618f35221926ff93/to-roi-my-son-sanctuary-vi.webp","en":"/media/ae6b8f4234db7679/to-roi-my-son-sanctuary-en.webp"}'::jsonb) WHERE "id" = 'my-son-sanctuary' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/5ca739013cf186fb/to-roi-my-son-hoi-an-vi.webp","en":"/media/cec8e7c4d121d5b9/to-roi-my-son-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'my-son-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/35a451d3e95e59f8/to-roi-danang-vi.webp","en":"/media/e48ebd419d1d1e22/to-roi-danang-en.webp"}'::jsonb) WHERE "id" = 'danang' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/4749d62b03161b04/to-roi-linh-ung-bay-mau-hoi-an-vi.webp","en":"/media/c0318ae37c7df594/to-roi-linh-ung-bay-mau-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'linh-ung-bay-mau-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/b392adee7c0e5587/to-roi-linh-ung-marble-bay-mau-hoi-an-vi.webp","en":"/media/8b4f8496de1c4ede/to-roi-linh-ung-marble-bay-mau-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'linh-ung-marble-bay-mau-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"en":"/media/da6e6369da6ec8fe/to-roi-bay-mau-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'bay-mau-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"en":"/media/9bb684a89ecccd56/to-roi-marble-bay-mau-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'marble-bay-mau-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"vi":"/media/781a34abcff06f03/to-roi-son-tra-sea-vi.webp","en":"/media/048ad4126cc5e007/to-roi-son-tra-sea-en.webp"}'::jsonb) WHERE "id" = 'son-tra-sea' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"en":"/media/0a3d3aaba81b47fc/to-roi-bana-late-start-en.webp"}'::jsonb) WHERE "id" = 'bana-late-start' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
--> statement-breakpoint
UPDATE "services" SET "program" = "program" || jsonb_build_object('flyers', '{"en":"/media/2aec2ed0ce63ed58/to-roi-linh-ung-marble-hoi-an-en.webp"}'::jsonb) WHERE "id" = 'linh-ung-marble-hoi-an' AND "program" IS NOT NULL AND coalesce("program"->'flyers', '{}'::jsonb) = '{}'::jsonb;
