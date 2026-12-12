-- Names ("Tờ rơi · tour · language") and the tag "tờ rơi" for the 32 S-TOURS flyers in the media library, if they were uploaded.
-- A name already typed in the admin is kept.
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Bà Nà Hills & Cầu Vàng · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '94433b264608d285';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Bà Nà Hills & Cầu Vàng · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '8cf127ca2e09786b';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Công viên suối khoáng nóng Núi Thần Tài · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '2c364731ac39be96';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Công viên suối khoáng nóng Núi Thần Tài · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '2f450465cf35eb03';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Cố đô Huế · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '43713de6f3403571';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Cố đô Huế · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '2604c82a57187326';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Cù Lao Chàm bằng cano · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '2f5c27ed6227c8cb';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Cù Lao Chàm bằng cano · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '747f4f78c7e26719';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Ngũ Hành Sơn & Phố cổ Hội An · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '6fdcc5a1189664d5';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Ngũ Hành Sơn & Phố cổ Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '61e93827071f3bb8';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Rừng dừa Bảy Mẫu bằng thuyền thúng · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '9770d16213a7b971';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Rừng dừa Bảy Mẫu bằng thuyền thúng · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '27063dc4b053f295';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · VinWonders Nam Hội An · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '3819b14df58e7102';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · VinWonders Nam Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '9942f9c42398c73a';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Thánh địa Mỹ Sơn · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '618f35221926ff93';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Thánh địa Mỹ Sơn · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'ae6b8f4234db7679';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Thánh địa Mỹ Sơn & Hội An · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '5ca739013cf186fb';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Thánh địa Mỹ Sơn & Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'cec8e7c4d121d5b9';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · City tour Đà Nẵng · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '35a451d3e95e59f8';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · City tour Đà Nẵng · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'e48ebd419d1d1e22';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Chùa Linh Ứng, Rừng dừa Bảy Mẫu & Hội An · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '4749d62b03161b04';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Chùa Linh Ứng, Rừng dừa Bảy Mẫu & Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'c0318ae37c7df594';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Linh Ứng, Ngũ Hành Sơn, Bảy Mẫu & Hội An · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'b392adee7c0e5587';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Linh Ứng, Ngũ Hành Sơn, Bảy Mẫu & Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '8b4f8496de1c4ede';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Rừng dừa Bảy Mẫu & Phố cổ Hội An · Tiếng Anh (bản 2, chưa dùng)'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'b424c27a0315c8ed';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Rừng dừa Bảy Mẫu & Phố cổ Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = 'da6e6369da6ec8fe';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Ngũ Hành Sơn, Rừng dừa Bảy Mẫu & Hội An · Tiếng Anh (bản 2, chưa dùng)'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '4d48f8bf1db455fc';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Ngũ Hành Sơn, Rừng dừa Bảy Mẫu & Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '9bb684a89ecccd56';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Lặn ngắm san hô Sơn Trà · Tiếng Việt'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '781a34abcff06f03';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Lặn ngắm san hô Sơn Trà · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '048ad4126cc5e007';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Bà Nà Hills khởi hành muộn · Nhóm nhỏ · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '0a3d3aaba81b47fc';
--> statement-breakpoint
UPDATE "media" SET "alt_vi" = coalesce("alt_vi", 'Tờ rơi · Chùa Linh Ứng, Ngũ Hành Sơn & Hội An · Tiếng Anh'), "tags" = CASE WHEN 'tờ rơi' = ANY("tags") THEN "tags" ELSE array_append("tags", 'tờ rơi') END WHERE "id" = '2aec2ed0ce63ed58';
