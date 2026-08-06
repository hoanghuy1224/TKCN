using System;
using System.Collections.Generic;
using NetTopologySuite.Geometries;

namespace TKCN.Api.Models;

public partial class VungThongBaoBay
{
    public int Id { get; set; }

    public MultiPolygon? Geom { get; set; }

    public long? Objectid { get; set; }

    public int? Ìd { get; set; }

    public string? MaDiem { get; set; }

    public string? Ten { get; set; }

    public string? PhamViThongBaoBay { get; set; }

    public double? ShapeLength { get; set; }

    public double? ShapeArea { get; set; }
}
