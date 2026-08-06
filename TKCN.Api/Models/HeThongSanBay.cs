using System;
using System.Collections.Generic;
using NetTopologySuite.Geometries;

namespace TKCN.Api.Models;

public partial class HeThongSanBay
{
    public int Id { get; set; }

    public Point? Geom { get; set; }

    public long? Objectid { get; set; }

    public string? MaDiem { get; set; }

    public string? TenTv { get; set; }

    public string? TenTa { get; set; }

    public string? ViTri { get; set; }

    public string? ToaDoLat { get; set; }

    public string? ToadoLong { get; set; }
}
