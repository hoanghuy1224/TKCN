using System;
using System.Collections.Generic;
using NetTopologySuite.Geometries;

namespace TKCN.Api.Models;

// Quan hệ 1-1 với SuCoKhanNguy: mỗi sự cố chỉ giữ 1 vùng tìm kiếm hiện hành,
// tính lại thì upsert đè lên bản ghi cũ (xem SuCoKhanNguyController).
public partial class KhuVucTimKiem
{
    public long Id { get; set; }

    public long SuCoKhanNguyId { get; set; }

    public MultiPolygon? VungTimKiem { get; set; }

    public Point? ToaDoLkp { get; set; }

    public Point? DiemDenD1 { get; set; }

    public Point? DiemDenD2 { get; set; }

    // 2 = theo đường bay, 3 = theo hai điểm. (1, 4 dành cho phase sau, hiện không dùng.)
    public int PhuongPhapXacDinh { get; set; }

    public string? DuongBay { get; set; }

    public double? HuongBay { get; set; }

    public double? VanToc { get; set; }

    public double? MoRongHaiBen { get; set; }

    public double? MoRongTheoHuong { get; set; }

    public double? ThoiGianDuKienT1 { get; set; }

    public double? ThoiGianDuKienT2 { get; set; }

    public double? SaiSoMayBayGapNan { get; set; }

    public double? SaiSoMayBayTimKiem { get; set; }

    public double? HeSoAnToan { get; set; }

    public Point? DiemElt { get; set; }

    // 1 = thuận, 2 = nghịch.
    public int? ChieuThuanNghich { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual SuCoKhanNguy SuCoKhanNguy { get; set; } = null!;
}
