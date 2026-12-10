CREATE TABLE "gallery_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"src" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"blur" text,
	"category" text DEFAULT 'places' NOT NULL,
	"caption" text,
	"caption_vi" text,
	"caption_ko" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"title_vi" text NOT NULL,
	"title_ko" text,
	"excerpt" text,
	"excerpt_vi" text,
	"excerpt_ko" text,
	"body" text NOT NULL,
	"body_vi" text NOT NULL,
	"body_ko" text,
	"cover" text,
	"published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_files" (
	"id" text PRIMARY KEY NOT NULL,
	"mime" text DEFAULT 'video/mp4' NOT NULL,
	"size" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "videos" (
	"id" text PRIMARY KEY NOT NULL,
	"src" text,
	"youtube" text,
	"facebook" text,
	"poster" text,
	"title" text NOT NULL,
	"title_vi" text NOT NULL,
	"title_ko" text,
	"place" text,
	"place_vi" text,
	"place_ko" text,
	"service_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "itinerary_days" ADD COLUMN "title_ko" text;--> statement-breakpoint
ALTER TABLE "itinerary_days" ADD COLUMN "details_ko" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "name_ko" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "duration_ko" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "description_ko" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "days" smallint;--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "gallery_photos_src_uq" ON "gallery_photos" USING btree ("src");--> statement-breakpoint
CREATE UNIQUE INDEX "posts_slug_uq" ON "posts" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "posts_published_idx" ON "posts" USING btree ("published","published_at");
--> statement-breakpoint
-- The six clips that used to be listed in src/lib/videos.ts become rows the admin can edit, hide or delete.
INSERT INTO "videos" ("id", "src", "poster", "title", "title_vi", "title_ko", "place", "place_vi", "place_ko", "service_id", "sort_order") VALUES
	('hoi-an-night', '/videos/hoi-an-lanterns.mp4', '/videos/hoi-an-lanterns.jpg', 'When Hoi An lights up', 'Khi Hội An lên đèn', '호이안에 불이 켜지면', 'Hoi An', 'Hội An', '호이안', (SELECT "id" FROM "services" WHERE "id" = 'heritage'), 10),
	('golden-bridge', '/videos/golden-bridge.mp4', '/videos/golden-bridge.jpg', 'Above the clouds at Ba Na', 'Trên mây ở Bà Nà', '구름 위의 바나힐', 'Ba Na Hills', 'Bà Nà Hills', '바나힐', (SELECT "id" FROM "services" WHERE "id" = 'bana'), 20),
	('basket-boat', '/videos/basket-boat.mp4', '/videos/basket-boat.jpg', 'Spinning in a basket boat', 'Xoay vòng thuyền thúng', '빙글빙글 바구니배', 'Cam Thanh, Hoi An', 'Cẩm Thanh, Hội An', '호이안 껌타인', (SELECT "id" FROM "services" WHERE "id" = 'heritage'), 30),
	('da-nang-beach', '/videos/da-nang-beach.mp4', '/videos/da-nang-beach.jpg', 'Morning on Da Nang''s coast', 'Buổi sáng biển Đà Nẵng', '다낭 해변의 아침', 'Da Nang', 'Đà Nẵng', '다낭', (SELECT "id" FROM "services" WHERE "id" = 'danang'), 40),
	('mountain-road', '/videos/mountain-road.mp4', '/videos/mountain-road.jpg', 'The road is the journey', 'Con đường cũng là hành trình', '길 자체가 여행이 되는 곳', 'Coastal road', 'Đường ven biển', '해안 도로', (SELECT "id" FROM "services" WHERE "id" = 'hue'), 50),
	('street-food', '/videos/vietnam-street-food.mp4', '/videos/vietnam-street-food.jpg', 'Taste like a local', 'Ăn như người địa phương', '현지인처럼 맛보기', 'Central Vietnam', 'Miền Trung', '베트남 중부', (SELECT "id" FROM "services" WHERE "id" = 'custom'), 60)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
-- The first 86 gallery photos (files in /public/images/gallery) that used to be listed in src/lib/gallery.ts.
INSERT INTO "gallery_photos" ("src", "width", "height", "blur", "category", "caption", "caption_vi", "caption_ko", "sort_order") VALUES
	('/images/gallery/g001.webp', 1080, 1350, 'data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAAAwAgCdASoNABAAA4BaJaACsAEekrl0Z40XAAD+rdZp/p6b64o9moJDreRUUu2CgRAldmrJ8tG3q0AKLDUFCQps7jvwjq4SAitZD7KJMzDZtj7Mrsdw3Q0fAAA=', 'places', 'Huyen Khong Cave, Marble Mountains', 'Động Huyền Không, Ngũ Hành Sơn', '오행산 후옌콩 동굴', 10),
	('/images/gallery/g002.webp', 1600, 1073, 'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAwAgCdASoQAAsAA4BaJagCdAELznhtSaEgAAD8Hq67kQvKB5L8IsBbrPBfoCd9plFrFNdFiUviEwId9eEZ5EVonRGO9X0FeHYazFWsNggMSoFx/XjWCiAA', 'places', 'Bay Mau Coconut Forest', 'Rừng dừa Bảy Mẫu', '바이머우 코코넛 숲', 20),
	('/images/gallery/g003.webp', 815, 1599, 'data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAAAwAgCdASoIABAAA4BaJbACdEf/gbjFw27j2AD+fVrrZXACTvQRLj1TIJlJqOVgubpcsoA1P3f/D3crmfUSkPFYhcxWw6HH/zYTwvnfUw7WtGI6GS6AV5PGgOYfTnMe0+y+ZfK2vYAAAA==', 'places', 'Hoi An lanterns', 'Đèn lồng Hội An', '호이안 등불', 30),
	('/images/gallery/g004.webp', 1400, 933, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADQAQCdASoQAAsAA4BaJbACdAD6hdk4AADeV8cBJ0pRO466lleluSRvrh/PvGqJyEePXjc1CoktOlAApoSRsfgMbxXFsT+lP5pU+67HVMyJaPjrAAA=', 'places', 'Hai Van Pass', 'Đèo Hải Vân', '하이반 고개', 40),
	('/images/gallery/g005.webp', 1600, 1200, 'data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAAAQAgCdASoQAAwAA4BaJYgCdAEOvC9s4PoAAP75E+H2g6iz3qU66ok2GOv/VcsZ4JlURTlipXsqn3w7IsHo71a+Yfw1xi+P3k3FjGh4AAA=', 'places', 'Hoai River by night', 'Sông Hoài về đêm', '밤의 호아이강', 50),
	('/images/gallery/g006.webp', 1600, 1059, 'data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAQAgCdASoQAAsAA4BaJbACdAEQ3UDEHv6AAP709YfC7xq+dy+kYZiV+qVaXJV27PjLcTFlS4LBzPt7eqs02GweuguwOMum8VOu8l+/2YcSx8VA+3t/9HFlZyTIAA==', 'places', 'Tra Que Vegetable Village', 'Làng rau Trà Quế', '짜꿰 채소 마을', 60),
	('/images/gallery/g007.webp', 901, 1600, 'data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAADQAQCdASoJABAAA4BaJYwCdAEOIkX1jAD+83Ah+Kzm8n5Uch1j+bquYEc9JQO+e83oi2TI9+gAAA==', 'guests', 'Golden Bridge, Ba Na Hills', 'Cầu Vàng, Bà Nà Hills', '바나힐 골든브릿지', 70),
	('/images/gallery/g008.webp', 1200, 1600, 'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQAgCdASoMABAAA4BaJZAC7AEQTFy+bfwAAP6ooR/zBj6c18Im8wuTXgNGjuM26T/RkmYM/N4lc7Untm51O11lU1vtiLIs+yHGmSXkonygcGHMjDoHgwAA', 'places', 'Bay Mau Coconut Forest', 'Rừng dừa Bảy Mẫu', '바이머우 코코넛 숲', 80),
	('/images/gallery/g009.webp', 1600, 901, 'data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADwAQCdASoQAAkAA4BaJQBOgMVL30CESQAA/gp4tG2nx6rinrvMBtFwF45sK/HlYBYbNOzca5fOABZl76ggcJ99jgAAAA==', 'places', 'Dragon Bridge, Han River', 'Cầu Rồng, sông Hàn', '한강 용다리', 90),
	('/images/gallery/g010.webp', 1600, 1079, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoQAAsAA4BaJbACdAEfhgTuIAAA/u2o/+KzvJ6CiTaFvKImUsLeMsBAEotvZZ5LNDdhdbKvFRRZiH+N/rQVeHGbY9Y4AA==', 'places', 'Cycling the Hoi An countryside', 'Đạp xe đồng quê Hội An', '호이안 전원 자전거', 100),
	('/images/gallery/g011.webp', 1280, 960, 'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQAgCdASoQAAwAA4BaJQBOgCHhiLHCTRqAAP7n/0jy0D8W0ksYBf/PaYQbL/3IBsYGhBPi+mhD8XVGSJm5vWDeccDHaCem/EU/AjV+aonhrsNwFrOcAAAA', 'guests', 'Japanese Covered Bridge, Hoi An', 'Chùa Cầu, Hội An', '호이안 내원교', 110),
	('/images/gallery/g012.webp', 1600, 844, 'data:image/webp;base64,UklGRnAAAABXRUJQVlA4IGQAAAAQAgCdASoQAAgAA4BaJbACdAYsPs8Bl3wAAP70oPvZ2YalsRzA0TiP0UAZt9n33bkGPQ8HzK6lO44EbETtkbQx+UwWs4NgsoNvuBkMTzmM1z8VXRd85pH8121deC2u8nQdzwAA', 'places', 'Floating lanterns, Hoi An', 'Thả đèn hoa đăng, Hội An', '호이안 소원 등불', 120),
	('/images/gallery/g013.webp', 901, 1600, 'data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAQAgCdASoJABAAA4BaJZgCdH8GJ/gbaKXQAP6bhbJTXIQW6S1cCH08kv1x42hb0ze+Yxj+n3VjWGC4+g/lzlPyeq7YTOPO+VNdMfSo1fCgCZ2RHjk3M2xVjULMMyoh4AA=', 'guests', 'Basket boat, coconut forest', 'Thuyền thúng rừng dừa', '코코넛 숲 바구니배', 130),
	('/images/gallery/g014.webp', 1200, 1600, 'data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAAAQAgCdASoMABAAA4BaJQBOgCPOrOU3NiQAAP7ur/qveWgek5wtV2vZ1mXwtU0uc+Tsxt0oVy15agZLkCa776WTCNK2YVCbUlBQQiRAAAA=', 'places', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 140),
	('/images/gallery/g015.webp', 1600, 901, 'data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAACwAQCdASoQAAkAA4BaJZQC7ADQPlRgAP21pnnTL8UffVoWosPqhvGVn2g1Zz9iu3VbvWY/+WJXn44TUBcOX3ILmYDxUgvdTF54yBKnAaAAAA==', 'guests', 'Thien Mu Pagoda, Hue', 'Chùa Thiên Mụ, Huế', '후에 티엔무 사원', 150),
	('/images/gallery/g016.webp', 1600, 1066, 'data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAADwAQCdASoQAAsAA4BaJbACdAENhuATYbQA/vkREGSehFcXHZplOT5TciXOWY38KoX8zs62rqtnhsaz9mo9DRoN3FKQ9rtGT/NR/DMwGimdBGl7DZ11LJDLZRs1hA6sOLAAAA==', 'places', 'Hoi An lanterns', 'Đèn lồng Hội An', '호이안 등불', 160),
	('/images/gallery/g017.webp', 1280, 960, 'data:image/webp;base64,UklGRnAAAABXRUJQVlA4IGQAAAAwAgCdASoQAAwAA4BaJZgCdAYv1We9IeXs8AD+bN1h+JsaWu7d2fI6nOr31OZ+Y94rhqxHGKssY19wv1JHzd6XrkwTWDs0NJWNM9CjicoqeP7GHq8E29xH/n8rlxY8Kr6mAAAA', 'car', NULL, NULL, NULL, 170),
	('/images/gallery/g018.webp', 1600, 901, 'data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAACQAQCdASoQAAkAA4BaJZwAAn08CiAA4Dcis9Kc2qVBqQx3yjAe/Ri1dbZqOgQkmCao66Zxj3EAFTPSAAAAAA==', 'guests', 'French Village, Ba Na Hills', 'Làng Pháp, Bà Nà Hills', '바나힐 프렌치 빌리지', 180),
	('/images/gallery/g019.webp', 1200, 1600, 'data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAAAQAgCdASoMABAAA4BaJbACdAEPELig+92AAP3dVCroNIcLX3crdrtrs1RBl11do6grVj+NvaRzswPPrr6f4iAA', 'places', 'Bay Mau Coconut Forest', 'Rừng dừa Bảy Mẫu', '바이머우 코코넛 숲', 190),
	('/images/gallery/g020.webp', 1080, 608, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAwAgCdASoQAAkAA4BaJZgCdAEVwpw0sa7koAD+0XuHbtMVClNXgN0DTjwfLxP8Wlgegs4ujiu7CzLllDKgzJdB3uuBdT+yD5GADllNSvtnj15wAAA=', 'places', 'Dragon Bridge by night', 'Cầu Rồng về đêm', '밤의 용다리', 200),
	('/images/gallery/g021.webp', 901, 1600, 'data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADwAQCdASoJABAAA4BaJZQCdAEPBokEBEAA/vHHOvmTCFnD44Afa2zNWMdMtDDyBcT60ppfi8hZUgkgAAA=', 'guests', 'Golden Bridge, Ba Na Hills', 'Cầu Vàng, Bà Nà Hills', '바나힐 골든브릿지', 210),
	('/images/gallery/g022.webp', 1200, 1600, 'data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAABwAgCdASoMABAAA4BaJbACdAYwnvuaywkTntOAAP72rymflMAIPyvtpW06xlAA227tc8ldrAGh4+TRS1jVB+zUMD8os8kSodn4hRA4AoNhF6nptzc0k7fEqYCI3J5ygeRqEXT4eB2HmJlPRM8OYAAA', 'places', 'Hoi An lanterns', 'Đèn lồng Hội An', '호이안 등불', 220),
	('/images/gallery/g023.webp', 1600, 901, 'data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADQAQCdASoQAAkAA4BaJZQCdADdax14AAD+7Fh2fkRO3QYu+a6Rt8bmlYuo9bESOhaWq65r68VgE+yQnbWn8SSc7IOrUFh7AAA=', 'places', 'Hoai River by night', 'Sông Hoài về đêm', '밤의 호아이강', 230),
	('/images/gallery/g024.webp', 700, 874, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAACwAQCdASoNABAAA4BaJYgCdACB3YSAAP7MUxZOmM5cBT9FCmvJCv8zUzP6ZpGVYZaMrUVXphey0C1Is7w8I3OpMxESncwrBwAAAA==', 'places', 'Hai Van Pass', 'Đèo Hải Vân', '하이반 고개', 240),
	('/images/gallery/g025.webp', 1600, 901, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAABwAgCdASoQAAkAA4BaJbACdIE5/+BYrJb4hjgAAP7uaWEcm/fISM6coEtrzSqK4Chy9eGtbDYwbmEICv0g6s8f/FwjktQEBFpS/asUHmukAAAA', 'places', 'Bay Mau Coconut Forest', 'Rừng dừa Bảy Mẫu', '바이머우 코코넛 숲', 250),
	('/images/gallery/g026.webp', 740, 1600, 'data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAACwAQCdASoHABAAA4BaJQBOgB5qq1XAAP5+ewr69euzogwRrEgwJo/1bxxtA123I0GdZGWWVFDlOUzXo4Xw0pSUj5mRjoCluPpgDvOgAAA=', 'places', 'Hoi An lanterns', 'Đèn lồng Hội An', '호이안 등불', 260),
	('/images/gallery/g027.webp', 1600, 1173, 'data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAACQAgCdASoQAAwAA4BaJbACdH8GJgWP+RVgwX1QAADb+QeD2oKhzRo/JSy7vL9LpI7mRSfMVRlb8qZsGfDzXINC6QrJbDmtUUOWbIkXEidFbs4qRe/ZOw7r7LoS1tZLSg9yRO3y+PcIlju2XjU3mnC2AAA=', 'places', 'Hoi An lanterns', 'Đèn lồng Hội An', '호이안 등불', 270),
	('/images/gallery/g028.webp', 1600, 901, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAACwAQCdASoQAAkAA4BaJbACdACeecUUAP7c6aS7GfSH1XPZ8QXs1N9Ut/Lr06A0TPi5K6kn1fbYX/jbrQ1sQxr2ZyDnlK6LNpgAAA==', 'places', 'Han River by night', 'Sông Hàn về đêm', '밤의 한강', 280),
	('/images/gallery/g029.webp', 901, 1600, 'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQAgCdASoJABAAA4BaJZgCdAD0uDH1ngOQAP6G8uj+KcVl1AvfpMc1DxGDtABvIRPLTIwkM++BA/vt/u0M/jBtbCHz/+IjZ+tmdeKjC5GC2ZZuIQOhgAAA', 'car', NULL, NULL, NULL, 290),
	('/images/gallery/g030.webp', 1600, 901, 'data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAACwAQCdASoQAAkAA4BaJQAAVbPWdkMAAP7pHrptiOapd4fYDBVYrl83pqf67yukEst7tl/sFtrfxm1M9g+FtePXdEXwAA==', 'car', NULL, NULL, NULL, 300),
	('/images/gallery/g031.webp', 1600, 901, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAAAQAgCdASoQAAkAA4BaJZwAD5Aw8B0kdmgAAP7uJkcmu64ZfxvgtkYbkqYZKZxHS5D2M6dD5W2HIgORf6d4Wu2NjMvghM4UtUkclsQJIAMUAAAA', 'car', NULL, NULL, NULL, 310),
	('/images/gallery/g032.webp', 898, 1600, 'data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADwAQCdASoJABAAA4BaJQBWABujqIREEQAA/uiI94JofS7u/qXmV97vCtVYuJMJB4uPSva69LCF3qs8JKJ/3jJGXDt2f4IJ3zMAHXhnXrEb5tF0lWAAAA==', 'car', NULL, NULL, NULL, 320),
	('/images/gallery/g033.webp', 1600, 900, 'data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAAAQAgCdASoQAAkAA4BaJbACdAEQ9RinLf2AAP5gJWxMQKnRtseRra4fUbgG7qY3wgcem+SGr0gjfR7FaaVvoMbFODApm/5OLg7LuzMttiWHk7HEbKVoizaWcAA=', 'car', NULL, NULL, NULL, 330),
	('/images/gallery/g034.webp', 1600, 901, 'data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAADwAQCdASoQAAkAA4BaJbACdADHTntmLgAAzXiEJx3u+UbIXURG4pDNQiG/g+Geevq2ZapVJSp6opcVgk1D6lRaFywRLjvLYAmriDFhlUqHBMGYBN2nKwXMkAAAAA==', 'guests', NULL, NULL, NULL, 340),
	('/images/gallery/g035.webp', 1600, 901, 'data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADwAQCdASoQAAkAA4BaJbACdAD1a6XqX/AA/pTsZWefSXZKHyXDEQsGCZT8sa5mFVJ/7IEC1u8G7enZXlbkFh6fs6NznfX6M34Kd8XqZFoTF4EA2WAAAA==', 'guests', NULL, NULL, NULL, 350),
	('/images/gallery/g036.webp', 1600, 901, 'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAADQAQCdASoQAAkAA4BaJbACdAClQxY/AAD13SbTXyF46Rlm4VjlzlOEFdZxhqhW2e4K6Vackx8r0DfxtD+L4TsvzHpER/GcGLUPLvCJPbIK3zAICpcJXQAA', 'guests', NULL, NULL, NULL, 360),
	('/images/gallery/g037.webp', 1600, 901, 'data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAAAQAgCdASoQAAkAA4BaJbACdADcW8dYuJQAAP6U7GVnn0l2Sh8k7VbzyYM5xyw9M0YOZ4/lztwZvhymhJ1cdfjnxk3RekFJd5g/i9TIudDLWW11gQAAAA==', 'guests', NULL, NULL, NULL, 370),
	('/images/gallery/g038.webp', 1600, 901, 'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQAgCdASoQAAkAA4BaJbACdAEWJex9CBoAAPlhdQ63+OlQzeqECw2mfcaaB30gtd5LUy0EEdCm1qU/yfqSH2VBajxtR0ueq3zwmRGTTc/eSBrtysW2QAAA', 'guests', NULL, NULL, NULL, 380),
	('/images/gallery/g039.webp', 1600, 901, 'data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAADwAQCdASoQAAkAA4BaJbACdDiAAPfWI4gA/PITGYJqwX+QSnVmSmHie9L2cTT5Tbn+TaY/ViuKPcRn5G6tJqEyoGlOOeYKDXHjP5IZNaCDtkmVtMY6rDUqdLAAAA==', 'guests', NULL, NULL, NULL, 390),
	('/images/gallery/g040.webp', 1600, 1200, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQAAwAA4BaJZgC7ADw7JdW1wAA/od/Gz7TuOrUIyGFQX+9gbyWR1hE018V1HgbVow8cfbO95KkTEOtE1tGnbS65yeSJMujxlQ4V2AA', 'guests', NULL, NULL, NULL, 400),
	('/images/gallery/g041.webp', 901, 1600, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAAAQAgCdASoJABAAA4BaJQBOgCP7nHixRrpgAP7vKxZTIZzOv7uzI2131ZG1yGJS8LmgQbJ9c1EL3R9gho3I0ITp5Sai+kybYAAAAA==', 'guests', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 410),
	('/images/gallery/g042.webp', 1600, 1067, 'data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAAAwAgCdASoQAAsAA4BaJbACdAD2PMqDxFo3gAD+0fSeTh97JfZoHei8Z1bg7oofJwy4+Mkwg8iHRSrrKolZZIEfvcxmOPCiVOXa4sXsXdaCD6pgZ+WF2WUSPyI6AAAA', 'guests', 'Coconut village, Hoi An', 'Làng dừa Hội An', '호이안 코코넛 마을', 420),
	('/images/gallery/g043.webp', 901, 1600, 'data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAAAQAgCdASoJABAAA4BaJbACdAD5WpPxOsgAAP7pVS1OxCirEuCC07MZ29NqgQFx7YlqNYjHBL/ZZnmi61Q162ACHg8Gq/KAitOE/wtCZYAAAA==', 'guests', 'Coconut village, Hoi An', 'Làng dừa Hội An', '호이안 코코넛 마을', 430),
	('/images/gallery/g044.webp', 901, 1600, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoJABAAA4BaJbACdAD0IMlV/AAA/un7SQPSQ+a7d49fEgA07c302soKJk3kGGp+tFAd5MEVOEvPO91bNz7T9qCX0j3w3cUYJTBYyzAA', 'guests', 'Coconut village, Hoi An', 'Làng dừa Hội An', '호이안 코코넛 마을', 440),
	('/images/gallery/g045.webp', 1600, 901, 'data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAwAgCdASoQAAkAA4BaJZQCdAYqXwRu1vPJBAD+1ir5/rNyANPTOyUsSlCByps00TGys0bkfy46B+xYySHnJTj3YAA=', 'guests', 'Hue Imperial City', 'Đại Nội Huế', '후에 황성', 450),
	('/images/gallery/g046.webp', 1600, 901, 'data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAAAQAgCdASoQAAkAA4BaJYwCdAEUoauD8LiAAP7ts12k28rIk1Vgs4BiOyzd88sUVyTEiLdpbuMlS58wUQAAAA==', 'guests', NULL, NULL, NULL, 460),
	('/images/gallery/g047.webp', 1600, 901, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoQAAkAA4BaJQBOgCBiUkU9+gAA4gYDtxyriZfDzuMxs3FgOTB6MTlcal9OBTsW+JOXECw4uD5pZOWdag/h2rrM74AAAA==', 'guests', NULL, NULL, NULL, 470),
	('/images/gallery/g048.webp', 1600, 901, 'data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoQAAkAA4BaJZQCdAEfZBvn38AA/ud8kiNLh4ZFUaKzw3P3BJBQ/WaW5CHbu47Q+OEfY0nEwmjTaEoESkvCYVQA', 'guests', NULL, NULL, NULL, 480),
	('/images/gallery/g049.webp', 901, 1600, 'data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAACwAQCdASoJABAAA4BaJQBOgCIBUSAAAP6RqWwyjw36kgTUzp0Ux3Wt8f7TNDLbJ1vX1yYJO4+o5StYBtL3lx+ZkVk3+MA0jkSeAAAA', 'guests', NULL, NULL, NULL, 490),
	('/images/gallery/g050.webp', 1600, 1200, 'data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAAAQAgCdASoQAAwAA4BaJbAC7AEWjRQtBD7AAPhjy2wf7febtapG4bXSFegehp3RqTp4yTp1UGa7gtzeyVgm++KkU3rQkTaY4evDNBmLqvpxPxAhmx79C7qm80pZkWfGE+CzBtqTgAA=', 'guests', NULL, NULL, NULL, 500),
	('/images/gallery/g051.webp', 901, 1600, 'data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAAAQAgCdASoJABAAA4BaJZQCdAEO9GonC6xYAP7vxB3nvfb3PB6V20tBGWOOSQHsJ6Zi5+3xk8U2xdb/BYiUjaJVATEAAA==', 'guests', NULL, NULL, NULL, 510),
	('/images/gallery/g052.webp', 1600, 901, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADwAQCdASoQAAkAA4BaJYgCdACmOWxMNwAA/VNd2igDS/qjmxVlbRedOHYcWDTrBg8ZlnZbTHCS0xkmXxl/8pRgzh26WjFbMnBj1GhFiCur2LkAAAA=', 'guests', NULL, NULL, NULL, 520),
	('/images/gallery/g053.webp', 1600, 901, 'data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAAAQAgCdASoQAAkAA4BaJYwCdH8AFmNNkbJYAP7N8Ca4gnDAk8Ciksj/ltb+Th/A6KwvUd9sJN8esOpSSftMT1P2F7wm2DWuXDIa0dFqK3D92bTNR7VwAA==', 'guests', NULL, NULL, NULL, 530),
	('/images/gallery/g054.webp', 1200, 1600, 'data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAADwAQCdASoMABAAA4BaJbACdADXA42W2AAA8/magWYMH0aK+gUlBWkL3zGLUN/IzefDcV6Z89X+Cw/ucFxqYxLNZBBbo1fwb8CTFFnaaY0K1yfOq++ik0r7bZcHvgAA', 'guests', 'Lantern street, Hoi An', 'Phố đèn lồng Hội An', '호이안 등불 거리', 540),
	('/images/gallery/g055.webp', 901, 1600, 'data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAwAgCdASoJABAAA4BaJaACdAEO9EIbf9HmAAD+1n2c/rQaARDqP4jTZx0GWE4tC2qkL9E/B5nW8fsZQcXHt/I+lxrtgAAA', 'guests', NULL, NULL, NULL, 550),
	('/images/gallery/g056.webp', 1600, 899, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAQAgCdASoQAAkAA4BaJYwCdAEN9DkHc3r8AP39Pcyz1XNysiPu7sHkrilNeqyVFaI7uevfTBsE+aDp7RHCUobSVVWLkHvXh5uQCHhcy8x3ue0AAAA=', 'guests', NULL, NULL, NULL, 560),
	('/images/gallery/g057.webp', 1600, 899, 'data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAACwAQCdASoQAAkAA4BaJQBdgB5GjaIAAP70X3qGEMajjjmubvju5PjdKCxEmv7XXb7P6VAbefXYm7/LQGrAGx+IkiIkMggAAAA=', 'guests', 'Hoi An by night', 'Hội An về đêm', '밤의 호이안', 570),
	('/images/gallery/g058.webp', 1600, 901, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADQAQCdASoQAAkAA4BaJQBOgCHqXsz+QAD2rVAp2f5L7YKZAWkz/pEq3cv2CXEr3L9zpdNxK1f1tarNTkFGschsMsWRzSCDe9f1c04jdQmNicAA', 'guests', NULL, NULL, NULL, 580),
	('/images/gallery/g059.webp', 1600, 1124, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQAAsAA4BaJQBdgCHpdPzN0gAA/qN8HecO1kFYOvQIqp7AnhXWzMTeIA7EJKowLUHWfk5rZLnP2qnd0HTD2BJ8iIBSkqbtP9ImU3AA', 'guests', NULL, NULL, NULL, 590),
	('/images/gallery/g060.webp', 1600, 901, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADQAQCdASoQAAkAA4BaJQBdgCBvQZ8bIAD+9YyOBQ0EZWGGmei54xuLBqXiznJPeRhOKMnzn8mfZC+L/fofnOu3GZ+KwQHICh+bdSZMYuFfZV29AAA=', 'guests', 'Hoi An by night', 'Hội An về đêm', '밤의 호이안', 600),
	('/images/gallery/g061.webp', 901, 1600, 'data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAACQAQCdASoJABAAA4BaJZACdAEOMcAA/u7L5GKVEHocJjKZht60HyUifPESwt5nwKCbXZHlO1d1LmHaJiftM32z9WGa6oVkhF5UgebIAAA=', 'guests', NULL, NULL, NULL, 610),
	('/images/gallery/g062.webp', 901, 1600, 'data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoJABAAA4BaJZwAAuc+qXk1IAD++LBYDnoU+Gb3+Qw9X/ib3WuGlzBCtF389PjOuKGnvwJmAAA=', 'guests', NULL, NULL, NULL, 620),
	('/images/gallery/g063.webp', 1200, 800, 'data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAAAwAgCdASoQAAsAA4BaJZwCw7DhfsA5mvC+AAD+2EM2KlFF96qta77FARKbB4gIdiLVNDb7j/boz6oFJ+fq59h1rKveyoriRJ4kwtRtOw3UcSAEJQX2ppVOAAA=', 'guests', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 630),
	('/images/gallery/g064.webp', 901, 1600, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAQAgCdASoJABAAA4BaJbACdGuAAs1tQVhIAP5hNPjkUr9fwzmB8Iex/aoMv09VBX6zNocxh8Vh7Byy9JGn/Px7kEVCT8VfO96qWggpazY89QYvAAA=', 'guests', 'Basket boat, coconut forest', 'Thuyền thúng rừng dừa', '코코넛 숲 바구니배', 640),
	('/images/gallery/g065.webp', 1600, 901, 'data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADQAQCdASoQAAkAA4BaJZwAAxYDiM1ggAD+Coi4LEfQKJaoWqg9AV/AK8FDCedc6/TBo8Ejh1NiBwQ+0W6ddpZjZeTgyaqtgAA=', 'guests', 'French Village, Ba Na Hills', 'Làng Pháp, Bà Nà Hills', '바나힐 프렌치 빌리지', 650),
	('/images/gallery/g066.webp', 1600, 901, 'data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAABwAQCdASoQAAkAA4BaJZwAAnyboADgNyKz0pzapUGpDHfKMB79GLV1tmo6BCurFfxdgNefQaNI2g9ZmJECAA==', 'guests', 'French Village, Ba Na Hills', 'Làng Pháp, Bà Nà Hills', '바나힐 프렌치 빌리지', 660),
	('/images/gallery/g067.webp', 901, 1600, 'data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoJABAAA4BaJYwCdAEPD3d1Fr50AP7Cj8VA983QjRqRge8SRPIP9WmaAf5vZgLO1bAi+zTDAj0REB+6TbJQ+gAA', 'guests', NULL, NULL, NULL, 670),
	('/images/gallery/g068.webp', 1600, 901, 'data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAAAQAgCdASoQAAkAA4BaJYwAAujdSP0nazQAAP71JGGwHHGUId+9jvsc6ujkNEcak2LYg05Ob33zPQgAAAA=', 'guests', NULL, NULL, NULL, 680),
	('/images/gallery/g069.webp', 901, 1600, 'data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoJABAAA4BaJQBOgCFsgUcDX4GAAPeAg1b7r3JjvrgmtwAYbb//JCFv8klqMmpn0kbccBw7fs1GLSVrAAA=', 'guests', NULL, NULL, NULL, 690),
	('/images/gallery/g070.webp', 901, 1600, 'data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAADQAQCdASoJABAAA4BaJQBOgCHEnOjyNAD+8c7QsuIhNVG27XKjr0ORZ3IJ7dFK1qQ3mccpGd3L5QNjemK7P10eAAA=', 'guests', 'Golden Bridge, Ba Na Hills', 'Cầu Vàng, Bà Nà Hills', '바나힐 골든브릿지', 700),
	('/images/gallery/g071.webp', 901, 1600, 'data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAAAQAgCdASoJABAAA4BaJYgCdADds/OeSk6AAP6vngt3EEMgBUpgi4mTLO3b6/1a9rfqwJeqSOVrEoyjYJdzsJwASB/m8QFkAAA=', 'guests', 'Golden Bridge, Ba Na Hills', 'Cầu Vàng, Bà Nà Hills', '바나힐 골든브릿지', 710),
	('/images/gallery/g072.webp', 901, 1600, 'data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADwAQCdASoJABAAA4BaJQBOgCHhaAHfGAAA/vYO1E1LWrg8XikUKMkW1Hspy8XPpMmktFN7TTCNt8kAAAA=', 'guests', 'Golden Bridge, Ba Na Hills', 'Cầu Vàng, Bà Nà Hills', '바나힐 골든브릿지', 720),
	('/images/gallery/g073.webp', 901, 1600, 'data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADQAQCdASoJABAAA4BaJZgCdADdK5/3MAD+tzzkTxIwRS/YYQhZlH1VOx+eMt+UOI28qMZnsyN7GrRMiLssGPiG00Hq9GAA', 'guests', NULL, NULL, NULL, 730),
	('/images/gallery/g074.webp', 901, 1600, 'data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAADwAQCdASoJABAAA4BaJYwCdAD0SqCgOAAA/t/DOWSkU8K/WIFG3jAWJC+txVSVjEb8grWOAr1o8pZJ4NXjUYaUlzYeEJAoIaW36c6Z5WVAAA==', 'guests', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 740),
	('/images/gallery/g075.webp', 1600, 901, 'data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAACwAQCdASoQAAkAA4BaJZwAAucgEHQAAP5b/yAHH5BQnpdM2ChFxt8Y9Zd9ScBIo5V6fSx6AaDF8AAA', 'guests', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 750),
	('/images/gallery/g076.webp', 1600, 901, 'data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAAAQAgCdASoQAAkAA4BaJZACdAD0ZwI2VrEAAP7trIzkorofqPo7Tbr4Wlmd23lLIxD62EUskvYVK0PlZrtnvBYrUgFvSaxTQwr+quu+aAB8QcAA', 'guests', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 760),
	('/images/gallery/g077.webp', 1600, 901, 'data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoQAAkAA4BaJagCdAD6JiaCsAAA/u5CguUnXE5sbuoiksdEEtDqtSgGXI8mls/NwfV42+yko+HbBpoNcmIeq9EAAAA=', 'guests', 'Golf trip, Da Nang', 'Golf Đà Nẵng', '다낭 골프 여행', 770),
	('/images/gallery/g078.webp', 1600, 901, 'data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAACQAQCdASoQAAkAA4BaJbACdABTpAAA3ZwYhb4/HnHTzk0LiQ0uQy4+/1wXCYRPwsKrHx8Ku0OHz4jZo9Wt/N2QSuBNOaHwAAA=', 'guests', 'Golf trip, Da Nang', 'Golf Đà Nẵng', '다낭 골프 여행', 780),
	('/images/gallery/g079.webp', 901, 1600, 'data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADQAQCdASoJABAAA4BaJagCdADycaiUAAD+7sTUx8EfWcvdvbMLnUGkbvbBAXSITtyEN7latcd4gZW7pHEl8HeM/yt/CRgoHMMcz4hSgNm4ukAdIAA=', 'guests', NULL, NULL, NULL, 790),
	('/images/gallery/g080.webp', 1600, 901, 'data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAAAwAgCdASoQAAkAA4BaJYgCdAEPDGwf3HzOIAD+14lZOm6XDD6RYsKY1HGzTKEo392K7LemS8n4tBFKCjUJLMkDKGkWd3YhxJ9QCAFSAAA=', 'guests', NULL, NULL, NULL, 800),
	('/images/gallery/g081.webp', 901, 1600, 'data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADwAQCdASoJABAAA4BaJYwCsAD0RvqelAAA/vfxYmwtmOGIzbf47lrY2zGnpYZ3W5P41M5BXyhcvzkj+N4XmHUkeQDwAA==', 'guests', NULL, NULL, NULL, 810),
	('/images/gallery/g082.webp', 901, 1600, 'data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoJABAAA4BaJZQAApyhWBt4QAD+9VVVCsaYbws8teWJzfHzQSnBL51X3TM68kYCluR1u4nFdh3hdfIzH0jQAA==', 'guests', 'French Village, Ba Na Hills', 'Làng Pháp, Bà Nà Hills', '바나힐 프렌치 빌리지', 820),
	('/images/gallery/g083.webp', 901, 1600, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAAAQAgCdASoJABAAA4BaJaACdAEfbHW8MaQAAP7qz5f3R7Nl3CZUjHWb5IhSaIa2J2ttTnyGren9GJt2xGJDIlYjM3MgcUNEIfwgAA==', 'guests', 'Basket boat, coconut forest', 'Thuyền thúng rừng dừa', '코코넛 숲 바구니배', 830),
	('/images/gallery/g084.webp', 1600, 901, 'data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAAAQAgCdASoQAAkAA4BaJZgCdH8AgohsQeKoAP2a/B+WWHquuHVWISqXLchYp8uCnJjqTapjOMFjdCf6Ax7lremzmVTkBnhNnjy4OiOsBeTqa903mvx8QLVsSLdhs6NJvv5Jn0PAAAA=', 'guests', NULL, NULL, NULL, 840),
	('/images/gallery/g085.webp', 901, 1600, 'data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoJABAAA4BaJQBOj+ACxwvmcWAA/vftL4zC+LUkNCJIWz/RdzMM7NihwPIeVnkKPiyZzYAL8BZF7oqGuo1qCDneaUAAAA==', 'guests', 'Hoi An Ancient Town', 'Phố cổ Hội An', '호이안 올드타운', 850),
	('/images/gallery/g086.webp', 901, 1600, 'data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADQAQCdASoJABAAA4BaJZQC7AEOroWz+AD+9+ayYZg8op08HffCYkEGyjs0JQvMm5yyAhV+a+nnsweYjCdmgcAA', 'guests', 'VinWonders', 'VinWonders', '빈원더스', 860)
ON CONFLICT ("src") DO NOTHING;
