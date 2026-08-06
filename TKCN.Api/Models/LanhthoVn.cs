
using System;
using System.Collections.Generic;
using NetTopologySuite.Geometries;

namespace TKCN.Api.Models;

public partial class LanhthoVn
{
    public int Id { get; set; }

    public MultiPolygon? Geom { get; set; }

    public long? Objectid { get; set; }

    public DateTime? NgayThuNhan { get; set; }

    public DateTime? NgayCapNhat { get; set; }

    public string? MaTrinhBay { get; set; }

    public string? SoPhienHieuManhBanDo { get; set; }

    public string? NguonDuLieu { get; set; }

    public double? DoChinhXac { get; set; }

    public string? MaDoiTuong { get; set; }

    public string? MaDonViHanhChinh { get; set; }

    public double? DienTich { get; set; }

    public string? Ten { get; set; }

    public int? DanSo { get; set; }

    public string? MaNhanDang { get; set; }

    public double? ShapeLength { get; set; }

    public double? ShapeArea { get; set; }
}
