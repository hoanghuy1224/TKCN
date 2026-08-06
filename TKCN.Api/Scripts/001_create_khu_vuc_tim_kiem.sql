-- Bảng khu_vuc_tim_kiem: lưu kết quả tính vùng tìm kiếm (khi máy bay lâm nạn) cho 1 sự cố.
-- Quan hệ 1-1 với su_co_khan_nguy (mỗi sự cố chỉ có 1 vùng tìm kiếm hiện hành, tính lại
-- thì upsert đè lên bản ghi cũ) -> UNIQUE trên su_co_khan_nguy_id.
--
-- Đặt tên bảng/cột theo snake_case giống su_co_khan_nguy (2 bảng này tạo cùng đợt, theo
-- convention Postgres chuẩn, KHÔNG theo style camelCase-quoted của các bảng GIS cũ như
-- "heThongSanBay").
--
-- Phase hiện tại chỉ cài đặt 2 phương pháp: "theo đường bay" (mã 2) và "theo hai điểm"
-- (mã 3). Các cột phục vụ PP1 "theo trạng thái máy bay" (mã 1), PP4 "theo điểm và hướng"
-- (mã 4) và phần chia % xác suất (sai_so_*, he_so_an_toan, diem_elt) được tạo sẵn theo
-- đúng cấu trúc hệ thống cũ để dành cho phase sau, hiện tại luôn NULL.
CREATE TABLE khu_vuc_tim_kiem (
    id                        bigserial PRIMARY KEY,
    su_co_khan_nguy_id        bigint NOT NULL
        REFERENCES su_co_khan_nguy (id) ON DELETE CASCADE,

    -- Kết quả: vùng tìm kiếm dạng đa giác (buffer từ đường bay hoặc từ đoạn LKP-điểm đến).
    vung_tim_kiem             geometry(MultiPolygon, 4326),

    -- Tham số đầu vào dùng chung cho cả 2 phương pháp.
    toa_do_lkp                geometry(Point, 4326),
    diem_den_d1               geometry(Point, 4326),
    diem_den_d2               geometry(Point, 4326),

    -- 2=theo đường bay, 3=theo hai điểm (1, 4 dành cho phase sau).
    phuong_phap_xac_dinh      integer NOT NULL,

    -- Tham số riêng cho PP "theo đường bay".
    duong_bay                 varchar(255),
    huong_bay                 double precision,
    van_toc                   double precision,
    mo_rong_hai_ben           double precision,
    mo_rong_theo_huong        double precision,
    thoi_gian_du_kien_t1      double precision,
    thoi_gian_du_kien_t2      double precision,

    -- Dành cho phase chia % xác suất sau này, hiện chưa dùng.
    sai_so_may_bay_gap_nan    double precision,
    sai_so_may_bay_tim_kiem   double precision,
    he_so_an_toan             double precision,
    diem_elt                  geometry(Point, 4326),

    -- 1=thuận, 2=nghịch (chiều đi trên đường bay khi dùng PP "theo đường bay").
    chieu_thuan_nghich        integer,

    created_at                timestamp without time zone NOT NULL DEFAULT now(),
    updated_at                timestamp without time zone NOT NULL DEFAULT now(),

    CONSTRAINT khu_vuc_tim_kiem_su_co_khan_nguy_id_key UNIQUE (su_co_khan_nguy_id)
);

CREATE INDEX khu_vuc_tim_kiem_vung_tim_kiem_gix ON khu_vuc_tim_kiem USING gist (vung_tim_kiem);
