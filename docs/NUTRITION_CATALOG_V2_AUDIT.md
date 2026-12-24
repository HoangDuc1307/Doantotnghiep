# Catalog nguyên liệu V2 — kiểm kê nguồn ngày 2026-12-23

## Kết quả

- Tệp nguồn FAO SMILING Vietnam chứa **164 mã thực phẩm phân biệt** trong sheet `WP3 FCT`, không phải 162 như trang giới thiệu. Kiểm kê độc lập bằng XML: 151 mã 4 chữ số và 13 mã 5 chữ số. Không bỏ hai dòng để ép khớp số công bố.
- Catalog V2 giữ tên Việt/Anh, trạng thái chỉ khi nguồn ghi rõ, nhóm thực phẩm, số dòng nguồn, cơ sở 100 g phần ăn được và checksum nguồn. Không suy ra phần thịt, loài hoặc trạng thái chỉ vì tên gần nhau.
- **164 hồ sơ metadata, 0 hồ sơ năng lượng mới đủ điều kiện import**. Cột `energy_kcal_per_100g` để trống; giá trị `ENERGY` gốc giữ riêng tại `source_energy_value`.
- Lý do: sheet `Components description` A6:C7 ghi đơn vị và công thức năng lượng mâu thuẫn. Sự phù hợp với phép tính 4/9/4 không phải bằng chứng xác nhận đơn vị của nhà xuất bản. Không tự đổi nhãn nguồn hay tính lại kcal để làm đầy catalog.
- Dry-run trên catalog hiện có: 19 source ID trùng các hồ sơ SMILING đã lưu; **không đề xuất insert/update** từ các dòng cách ly. Không sửa DB kho, liên kết food_id hay snapshot thực đơn cũ.
- Khi dùng importer V1, 28 dòng vẫn được parse để kiểm tra fixture nhưng 19 dòng mang cờ `energy_metadata_unit_erratum_interpreted_not_official` cũng bị loại khỏi tập ghi. 9 dòng còn lại chỉ là hồ sơ có đơn vị năng lượng đọc được, không tự trở thành `validated`.
- Các hệ số đơn vị gia đình cũ cho 23 tên thực phẩm không có dẫn nguồn từng quy tắc được giữ tại `unverified_food_units` nhưng không dùng tính kcal. Đơn vị khối lượng chuẩn vẫn hoạt động. Đây là giảm mức tự động sai, không phải mất dữ liệu người dùng.

## Nguồn và tái lập

- Nguồn: National Institute of Nutrition, Vietnam / Wageningen University, SMILING Vietnam 2013, FAO INFOODS.
- [Workbook gốc](https://www.fao.org/fileadmin/templates/food_composition/documents/FCT_SMILING_PROJECT_ASIA/D3_5a_SMILING_FCT_Vietnam_180713_protected.xlsx?download=1).
- SHA-256: `b0a5ca117dc831ade88b34b6ff998ec885468070c95c3b1ed2aefaf78f77432f`.
- Quy định DLPL: chỉ tra cứu theo nhu cầu, không crawl toàn bộ API để sao chép catalog; giữ nguồn khi hiển thị dữ liệu. [Tài liệu và quy định](https://api.dulieuphapluat.vn/tai-lieu).

```powershell
python backend/scripts/build-nutrition-catalog.py --self-test
python backend/scripts/build-nutrition-catalog.py --output docs/PWA_Nutrition_Catalog_V2.csv --manifest docs/PWA_Nutrition_Catalog_V2.manifest.json --runtime-output backend/src/data/nutrition_catalog_v2.json
cd backend
node --test scripts/nutrition-catalog.test.js
node scripts/import-pwa-nutrition-reference.js --catalog-v2 --dry-run
```

Importer mặc định dry-run. V1 vẫn kiểm tra đúng 28 hồ sơ; V2 kiểm tra manifest, checksum, mã nguồn, số cột, trường bắt buộc và cờ cách ly. `--apply` ghi dữ liệu đủ điều kiện; `--rollback` thử transaction rồi rollback. Chưa phê duyệt áp catalog vào DB đang dùng. Không tự nâng `reference_only` thành `validated`.

## Cổng mở tiếp theo

1. Đối chiếu đơn vị ENERGY bằng nguồn gốc có đơn vị rõ ràng hoặc giải thích chính thức; hồ sơ chưa đủ chứng cứ tiếp tục chỉ phục vụ nhận diện/tìm kiếm.
2. Xác minh nguồn và điều kiện kích cỡ/phần ăn được cho từng hệ số quy đổi trước khi kích hoạt lại; không quy đổi sống/chín mặc định.
3. Rà báo cáo chênh lệch, backup và được duyệt trước mọi lần ghi catalog đang dùng. Số hồ sơ tìm được và số hồ sơ đủ điều kiện tính kcal phải báo cáo riêng.
