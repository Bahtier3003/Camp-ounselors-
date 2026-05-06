using Microsoft.AspNetCore.Mvc;
using CampAppAPI.Data;
using CampAppAPI.DTOs;

namespace CampAppAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BuildingsController : ControllerBase
{
    private readonly AppDbContext _context;

    private readonly Dictionary<string, Dictionary<int, List<string>>> _roomsByFloor = new()
    {
        ["Солнечная"] = new()
        {
            [1] = Enumerable.Range(101, 8).Select(n => n.ToString()).ToList(),   // 101-108
            [2] = Enumerable.Range(201, 12).Select(n => n.ToString()).ToList(),  // 201-212
            [3] = Enumerable.Range(301, 12).Select(n => n.ToString()).ToList()   // 301-312
        },
        ["Морская"] = new()
        {
            [1] = Enumerable.Range(101, 8).Select(n => n.ToString()).ToList(),
            [2] = Enumerable.Range(201, 12).Select(n => n.ToString()).ToList(),
            [3] = Enumerable.Range(301, 12).Select(n => n.ToString()).ToList()
        },
        ["Жемчужная"] = new()
        {
            [1] = Enumerable.Range(101, 8).Select(n => n.ToString()).ToList(),
            [2] = Enumerable.Range(201, 12).Select(n => n.ToString()).ToList(),
            [3] = Enumerable.Range(301, 12).Select(n => n.ToString()).ToList()
        },
        ["Звездная"] = new()
        {
            [1] = Enumerable.Range(101, 8).Select(n => n.ToString()).ToList(),
            [2] = Enumerable.Range(201, 12).Select(n => n.ToString()).ToList(),
            [3] = Enumerable.Range(301, 12).Select(n => n.ToString()).ToList()
        },
        ["Изумрудная"] = new()
        {
            [1] = Enumerable.Range(101, 8).Select(n => n.ToString()).ToList(),
            [2] = Enumerable.Range(201, 12).Select(n => n.ToString()).ToList(),
            [3] = Enumerable.Range(301, 12).Select(n => n.ToString()).ToList()
        }
    };

    public BuildingsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var buildings = _context.Buildings.ToList();

        var result = new List<BuildingDto>();

        foreach (var building in buildings)
        {
            var floors = new List<FloorInfoDto>();

            for (int floorNum = 1; floorNum <= 3; floorNum++)
            {
                var rooms = _roomsByFloor[building.Name].ContainsKey(floorNum)
                    ? _roomsByFloor[building.Name][floorNum]
                    : new List<string>();

                var squads = _context.Squads
                    .Where(s => s.BuildingName == building.Name && s.FloorNumber == floorNum)
                    .Select(s => new SquadDto
                    {
                        Id = s.Id,
                        Number = s.Number,
                        Room = s.Room,
                        ChildrenCount = s.ChildrenCount
                    })
                    .ToList();

                floors.Add(new FloorInfoDto
                {
                    Number = floorNum,
                    Rooms = rooms,
                    Squads = squads
                });
            }

            result.Add(new BuildingDto
            {
                Id = building.Id,
                Name = building.Name,
                Floors = floors
            });
        }

        return Ok(result);
    }
}