using System;
using System.Collections.Generic;
using NetTopologySuite.Geometries;

namespace TKCN.Api.Models;

public partial class HethongDuongBay
{
    public int Id { get; set; }

    public MultiLineString? Geom { get; set; }

    public long? Objectid { get; set; }

    public string? TenDuongBay { get; set; }

    public int? SoChieuBay { get; set; }

    public string? PhanLoai { get; set; }

    public double? PhuongVi1 { get; set; }

    public double? PhuongVi2 { get; set; }

    public string? GioiHanTren { get; set; }

    public string? GioiHanDuoi { get; set; }

    public int? DoCaoThapNhat { get; set; }

    public string? Goc { get; set; }

    public int? Khoangcach { get; set; }

    public string? TinhnangDanDuong { get; set; }

    public double? ShapeLength { get; set; }
}
