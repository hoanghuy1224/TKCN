using System;
using System.Collections.Generic;
using NetTopologySuite.Geometries;

namespace TKCN.Api.Models;

public partial class SuCoKhanNguy
{
    public long Id { get; set; }

    public string TenSuCo { get; set; } = null!;

    public string? TenChuyenBay { get; set; }

    public string? MucDoSuCo { get; set; }

    public int? DoCao { get; set; }

    public double? HuongBay { get; set; }

    public double? VanToc { get; set; }

    public string? DiemKhoiHanh { get; set; }

    public string? DiemDen { get; set; }

    public string? DuongBay { get; set; }

    public string? LoaiTauBay { get; set; }

    public string? DangBa { get; set; }

    public string? MauSacTauBay { get; set; }

    public string? HangHangKhong { get; set; }

    // Chuỗi DMS cũ, KHÔNG dùng để tính toán (dùng ViTriLkp geometry bên dưới).
    public string? ToaDoLkp { get; set; }

    public Point? ViTriLkp { get; set; }

    public string? DiaDiemSuCo { get; set; }

    public DateTime? ThoiGianXayRa { get; set; }

    public TimeOnly? GioCatCanh { get; set; }

    public TimeOnly? GioDuKienHaCanh { get; set; }

    public string? ChiTietSuCo { get; set; }

    public string? DieuKienKhiTuong { get; set; }

    public string? DiaHinh { get; set; }

    public string? MoTaTinBao { get; set; }

    public string? NguonTinBao { get; set; }

    public string? YDinhToLai { get; set; }

    public int? SoHanhKhach { get; set; }

    public int? SoPhiHanhDoan { get; set; }

    public string? SanBayDuBi { get; set; }

    public DateTime? CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public virtual KhuVucTimKiem? KhuVucTimKiem { get; set; }
}
