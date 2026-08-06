using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using TKCN.Api.Models;

namespace TKCN.Api.Data;

public partial class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<HeThongSanBay> HeThongSanBay { get; set; }

    public virtual DbSet<HethongDuongBay> HethongDuongBay { get; set; }

    public virtual DbSet<KhuVucTimKiem> KhuVucTimKiem { get; set; }

    public virtual DbSet<LanhthoVn> LanhthoVn { get; set; }

    public virtual DbSet<SuCoKhanNguy> SuCoKhanNguy { get; set; }

    public virtual DbSet<VungBien> VungBien { get; set; }

    public virtual DbSet<VungThongBaoBay> VungThongBaoBay { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder
            .HasPostgresExtension("fuzzystrmatch")
            .HasPostgresExtension("postgis")
            .HasPostgresExtension("tiger", "postgis_tiger_geocoder")
            .HasPostgresExtension("topology", "postgis_topology");

        modelBuilder.Entity<HeThongSanBay>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("heThongSanBay_pkey");

            entity.ToTable("heThongSanBay");

            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnName("id");
            entity.Property(e => e.Geom)
                .HasColumnType("geometry(PointZ,4326)")
                .HasColumnName("geom");
            entity.Property(e => e.MaDiem)
                .HasMaxLength(100)
                .HasColumnName("maDiem");
            entity.Property(e => e.Objectid).HasColumnName("OBJECTID");
            entity.Property(e => e.TenTa)
                .HasMaxLength(100)
                .HasColumnName("tenTA");
            entity.Property(e => e.TenTv)
                .HasMaxLength(50)
                .HasColumnName("tenTV");
            entity.Property(e => e.ToaDoLat)
                .HasMaxLength(50)
                .HasColumnName("toaDoLat");
            entity.Property(e => e.ToadoLong)
                .HasMaxLength(50)
                .HasColumnName("toadoLong");
            entity.Property(e => e.ViTri)
                .HasMaxLength(200)
                .HasColumnName("viTri");
        });

        modelBuilder.Entity<HethongDuongBay>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("hethongDuongBay_pkey");

            entity.ToTable("hethongDuongBay");

            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnName("id");
            entity.Property(e => e.DoCaoThapNhat).HasColumnName("doCaoThapNhat");
            entity.Property(e => e.Geom)
                .HasColumnType("geometry(MultiLineStringZ,4326)")
                .HasColumnName("geom");
            entity.Property(e => e.GioiHanDuoi)
                .HasMaxLength(50)
                .HasColumnName("gioiHanDuoi");
            entity.Property(e => e.GioiHanTren)
                .HasMaxLength(50)
                .HasColumnName("gioiHanTren");
            entity.Property(e => e.Goc).HasMaxLength(50);
            entity.Property(e => e.Khoangcach).HasColumnName("khoangcach");
            entity.Property(e => e.Objectid).HasColumnName("OBJECTID");
            entity.Property(e => e.PhanLoai)
                .HasMaxLength(50)
                .HasColumnName("phanLoai");
            entity.Property(e => e.PhuongVi1).HasColumnName("phuongVi1");
            entity.Property(e => e.PhuongVi2).HasColumnName("phuongVi2");
            entity.Property(e => e.ShapeLength).HasColumnName("SHAPE_Length");
            entity.Property(e => e.SoChieuBay).HasColumnName("soChieuBay");
            entity.Property(e => e.TenDuongBay)
                .HasMaxLength(50)
                .HasColumnName("tenDuongBay");
            entity.Property(e => e.TinhnangDanDuong).HasMaxLength(50);
        });

        modelBuilder.Entity<KhuVucTimKiem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("khu_vuc_tim_kiem_pkey");

            entity.ToTable("khu_vuc_tim_kiem");

            entity.HasIndex(e => e.SuCoKhanNguyId, "khu_vuc_tim_kiem_su_co_khan_nguy_id_key").IsUnique();

            entity.HasIndex(e => e.VungTimKiem, "khu_vuc_tim_kiem_vung_tim_kiem_gix").HasMethod("gist");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ChieuThuanNghich).HasColumnName("chieu_thuan_nghich");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.DiemDenD1)
                .HasColumnType("geometry(Point,4326)")
                .HasColumnName("diem_den_d1");
            entity.Property(e => e.DiemDenD2)
                .HasColumnType("geometry(Point,4326)")
                .HasColumnName("diem_den_d2");
            entity.Property(e => e.DiemElt)
                .HasColumnType("geometry(Point,4326)")
                .HasColumnName("diem_elt");
            entity.Property(e => e.DuongBay)
                .HasMaxLength(255)
                .HasColumnName("duong_bay");
            entity.Property(e => e.HeSoAnToan).HasColumnName("he_so_an_toan");
            entity.Property(e => e.HuongBay).HasColumnName("huong_bay");
            entity.Property(e => e.MoRongHaiBen).HasColumnName("mo_rong_hai_ben");
            entity.Property(e => e.MoRongTheoHuong).HasColumnName("mo_rong_theo_huong");
            entity.Property(e => e.PhuongPhapXacDinh).HasColumnName("phuong_phap_xac_dinh");
            entity.Property(e => e.SaiSoMayBayGapNan).HasColumnName("sai_so_may_bay_gap_nan");
            entity.Property(e => e.SaiSoMayBayTimKiem).HasColumnName("sai_so_may_bay_tim_kiem");
            entity.Property(e => e.SuCoKhanNguyId).HasColumnName("su_co_khan_nguy_id");
            entity.Property(e => e.ThoiGianDuKienT1).HasColumnName("thoi_gian_du_kien_t1");
            entity.Property(e => e.ThoiGianDuKienT2).HasColumnName("thoi_gian_du_kien_t2");
            entity.Property(e => e.ToaDoLkp)
                .HasColumnType("geometry(Point,4326)")
                .HasColumnName("toa_do_lkp");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("updated_at");
            entity.Property(e => e.VanToc).HasColumnName("van_toc");
            entity.Property(e => e.VungTimKiem)
                .HasColumnType("geometry(MultiPolygon,4326)")
                .HasColumnName("vung_tim_kiem");

            entity.HasOne(d => d.SuCoKhanNguy).WithOne(p => p.KhuVucTimKiem)
                .HasForeignKey<KhuVucTimKiem>(d => d.SuCoKhanNguyId)
                .HasConstraintName("khu_vuc_tim_kiem_su_co_khan_nguy_id_fkey");
        });

        modelBuilder.Entity<LanhthoVn>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("LanhthoVN_pkey");

            entity.ToTable("LanhthoVN");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DanSo).HasColumnName("danSo");
            entity.Property(e => e.DienTich).HasColumnName("dienTich");
            entity.Property(e => e.DoChinhXac).HasColumnName("doChinhXac");
            entity.Property(e => e.Geom)
                .HasColumnType("geometry(MultiPolygon,4326)")
                .HasColumnName("geom");
            entity.Property(e => e.MaDoiTuong)
                .HasMaxLength(4)
                .HasColumnName("maDoiTuong");
            entity.Property(e => e.MaDonViHanhChinh)
                .HasMaxLength(20)
                .HasColumnName("maDonViHanhChinh");
            entity.Property(e => e.MaNhanDang)
                .HasMaxLength(18)
                .HasColumnName("maNhanDang");
            entity.Property(e => e.MaTrinhBay)
                .HasMaxLength(10)
                .HasColumnName("maTrinhBay");
            entity.Property(e => e.NgayCapNhat)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("ngayCapNhat");
            entity.Property(e => e.NgayThuNhan)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("ngayThuNhan");
            entity.Property(e => e.NguonDuLieu)
                .HasMaxLength(150)
                .HasColumnName("nguonDuLieu");
            entity.Property(e => e.Objectid).HasColumnName("OBJECTID");
            entity.Property(e => e.ShapeArea).HasColumnName("SHAPE_Area");
            entity.Property(e => e.ShapeLength).HasColumnName("SHAPE_Length");
            entity.Property(e => e.SoPhienHieuManhBanDo)
                .HasMaxLength(20)
                .HasColumnName("soPhienHieuManhBanDo");
            entity.Property(e => e.Ten)
                .HasMaxLength(150)
                .HasColumnName("ten");
        });

        modelBuilder.Entity<SuCoKhanNguy>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("su_co_khan_nguy_pkey");

            entity.ToTable("su_co_khan_nguy");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ChiTietSuCo).HasColumnName("chi_tiet_su_co");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.DangBa)
                .HasMaxLength(100)
                .HasColumnName("dang_ba");
            entity.Property(e => e.DiaDiemSuCo).HasColumnName("dia_diem_su_co");
            entity.Property(e => e.DiaHinh)
                .HasMaxLength(100)
                .HasColumnName("dia_hinh");
            entity.Property(e => e.DiemDen)
                .HasMaxLength(255)
                .HasColumnName("diem_den");
            entity.Property(e => e.DiemKhoiHanh)
                .HasMaxLength(255)
                .HasColumnName("diem_khoi_hanh");
            entity.Property(e => e.DieuKienKhiTuong).HasColumnName("dieu_kien_khi_tuong");
            entity.Property(e => e.DoCao).HasColumnName("do_cao");
            entity.Property(e => e.DuongBay)
                .HasMaxLength(255)
                .HasColumnName("duong_bay");
            entity.Property(e => e.GioCatCanh).HasColumnName("gio_cat_canh");
            entity.Property(e => e.GioDuKienHaCanh).HasColumnName("gio_du_kien_ha_canh");
            entity.Property(e => e.HangHangKhong)
                .HasMaxLength(255)
                .HasColumnName("hang_hang_khong");
            entity.Property(e => e.HuongBay).HasColumnName("huong_bay");
            entity.Property(e => e.LoaiTauBay)
                .HasMaxLength(100)
                .HasColumnName("loai_tau_bay");
            entity.Property(e => e.MauSacTauBay)
                .HasMaxLength(100)
                .HasColumnName("mau_sac_tau_bay");
            entity.Property(e => e.MoTaTinBao).HasColumnName("mo_ta_tin_bao");
            entity.Property(e => e.MucDoSuCo)
                .HasMaxLength(50)
                .HasColumnName("muc_do_su_co");
            entity.Property(e => e.NguonTinBao)
                .HasMaxLength(255)
                .HasColumnName("nguon_tin_bao");
            entity.Property(e => e.SanBayDuBi)
                .HasMaxLength(255)
                .HasColumnName("san_bay_du_bi");
            entity.Property(e => e.SoHanhKhach)
                .HasDefaultValue(0)
                .HasColumnName("so_hanh_khach");
            entity.Property(e => e.SoPhiHanhDoan)
                .HasDefaultValue(0)
                .HasColumnName("so_phi_hanh_doan");
            entity.Property(e => e.TenChuyenBay)
                .HasMaxLength(100)
                .HasColumnName("ten_chuyen_bay");
            entity.Property(e => e.TenSuCo)
                .HasMaxLength(255)
                .HasColumnName("ten_su_co");
            entity.Property(e => e.ThoiGianXayRa)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("thoi_gian_xay_ra");
            entity.Property(e => e.ToaDoLkp).HasColumnName("toa_do_lkp");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("updated_at");
            entity.Property(e => e.VanToc).HasColumnName("van_toc");
            entity.Property(e => e.ViTriLkp)
                .HasColumnType("geometry(Point,4326)")
                .HasColumnName("vi_tri_lkp");
            entity.Property(e => e.YDinhToLai).HasColumnName("y_dinh_to_lai");
        });

        modelBuilder.Entity<VungBien>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("vungBien_pkey");

            entity.ToTable("vungBien");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DoChinhXac).HasColumnName("doChinhXac");
            entity.Property(e => e.Geom)
                .HasColumnType("geometry(MultiPolygon,4326)")
                .HasColumnName("geom");
            entity.Property(e => e.MaDoiTuong)
                .HasMaxLength(4)
                .HasColumnName("maDoiTuong");
            entity.Property(e => e.MaNhanDang)
                .HasMaxLength(18)
                .HasColumnName("maNhanDang");
            entity.Property(e => e.MaTrinhBay)
                .HasMaxLength(10)
                .HasColumnName("maTrinhBay");
            entity.Property(e => e.NgayCapNhat)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("ngayCapNhat");
            entity.Property(e => e.NgayThuNhan)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("ngayThuNhan");
            entity.Property(e => e.NguonDuLieu)
                .HasMaxLength(150)
                .HasColumnName("nguonDuLieu");
            entity.Property(e => e.Objectid).HasColumnName("OBJECTID");
            entity.Property(e => e.ShapeArea).HasColumnName("SHAPE_Area");
            entity.Property(e => e.ShapeLength).HasColumnName("SHAPE_Length");
            entity.Property(e => e.SoPhienHieuManhBanDo)
                .HasMaxLength(20)
                .HasColumnName("soPhienHieuManhBanDo");
            entity.Property(e => e.Ten)
                .HasMaxLength(150)
                .HasColumnName("ten");
        });

        modelBuilder.Entity<VungThongBaoBay>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("vungThongBaoBay_pkey");

            entity.ToTable("vungThongBaoBay");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Geom)
                .HasColumnType("geometry(MultiPolygonZM,4326)")
                .HasColumnName("geom");
            entity.Property(e => e.MaDiem)
                .HasMaxLength(50)
                .HasColumnName("maDiem");
            entity.Property(e => e.Objectid).HasColumnName("OBJECTID");
            entity.Property(e => e.PhamViThongBaoBay)
                .HasMaxLength(50)
                .HasColumnName("phamViThongBaoBay");
            entity.Property(e => e.ShapeArea).HasColumnName("SHAPE_Area");
            entity.Property(e => e.ShapeLength).HasColumnName("SHAPE_Length");
            entity.Property(e => e.Ten).HasMaxLength(50);
            entity.Property(e => e.Ìd).HasColumnName("ìd");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
