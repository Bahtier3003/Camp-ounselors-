using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CampAppAPI.Data;
using CampAppAPI.DTOs;
using CampAppAPI.Models;

namespace CampAppAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SquadsController : ControllerBase
{
    private readonly AppDbContext _context;

    public SquadsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var squads = await _context.Squads
                .Include(s => s.Counselors)
                .ToListAsync();

            var result = squads.Select(s => new SquadDto
            {
                Id = s.Id,
                Number = s.Number,
                BuildingName = s.BuildingName,
                FloorNumber = s.FloorNumber,
                Room = s.Room,
                ChildrenCount = s.ChildrenCount,
                ShiftNumber = s.ShiftNumber,
                ShiftPeriod = s.ShiftPeriod,
                Rooms = s.Rooms != null ? System.Text.Json.JsonSerializer.Deserialize<List<string>>(s.Rooms) : null,
                Counselors = s.Counselors?.Select(c => new CounselorSimpleDto
                {
                    Id = c.Id,
                    FullName = c.FullName,
                    Phone = c.Phone,
                    Position = c.Position
                }).ToList()
            }).ToList();

            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        try
        {
            var squad = await _context.Squads
                .Include(s => s.Counselors)
                .FirstOrDefaultAsync(s => s.Id == id);

            if (squad == null)
                return NotFound(new { message = "Отряд не найден" });

            var result = new SquadDto
            {
                Id = squad.Id,
                Number = squad.Number,
                BuildingName = squad.BuildingName,
                FloorNumber = squad.FloorNumber,
                Room = squad.Room,
                ChildrenCount = squad.ChildrenCount,
                ShiftNumber = squad.ShiftNumber,
                ShiftPeriod = squad.ShiftPeriod,
                Rooms = squad.Rooms != null ? System.Text.Json.JsonSerializer.Deserialize<List<string>>(squad.Rooms) : null,
                Counselors = squad.Counselors?.Select(c => new CounselorSimpleDto
                {
                    Id = c.Id,
                    FullName = c.FullName,
                    Phone = c.Phone,
                    Position = c.Position
                }).ToList()
            };

            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateSquadRequest request)
    {
        try
        {
            if (request == null)
            {
                return BadRequest(new { message = "Данные не получены" });
            }

            // Создаем отряд
            var squad = new Squad
            {
                Number = request.Number,
                BuildingName = request.BuildingName,
                FloorNumber = request.FloorNumber,
                Room = request.Room,
                ChildrenCount = request.ChildrenCount,
                ShiftNumber = request.ShiftNumber,
                ShiftPeriod = request.ShiftPeriod,
                Rooms = request.Rooms != null && request.Rooms.Any()
                    ? System.Text.Json.JsonSerializer.Serialize(request.Rooms)
                    : null
            };

            _context.Squads.Add(squad);
            await _context.SaveChangesAsync();

            // Назначаем вожатых
            if (request.CounselorIds != null && request.CounselorIds.Any())
            {
                var counselors = await _context.Counselors
                    .Where(c => request.CounselorIds.Contains(c.Id))
                    .ToListAsync();

                foreach (var counselor in counselors)
                {
                    counselor.SquadId = squad.Id;
                }
                await _context.SaveChangesAsync();
            }

            return Ok(new { id = squad.Id, message = "Отряд создан" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message, stack = ex.StackTrace });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateSquadRequest request)
    {
        try
        {
            var squad = await _context.Squads.FindAsync(id);
            if (squad == null)
                return NotFound(new { message = "Отряд не найден" });

            squad.Number = request.Number;
            squad.BuildingName = request.BuildingName;
            squad.FloorNumber = request.FloorNumber;
            squad.Room = request.Room;
            squad.ChildrenCount = request.ChildrenCount;
            squad.ShiftNumber = request.ShiftNumber;
            squad.ShiftPeriod = request.ShiftPeriod;
            squad.Rooms = request.Rooms != null && request.Rooms.Any()
                ? System.Text.Json.JsonSerializer.Serialize(request.Rooms)
                : null;

            await _context.SaveChangesAsync();

            return Ok(new { message = "Отряд обновлен" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var squad = await _context.Squads.FindAsync(id);
            if (squad == null)
                return NotFound(new { message = "Отряд не найден" });

            // Освобождаем вожатых
            var counselors = await _context.Counselors.Where(c => c.SquadId == id).ToListAsync();
            foreach (var counselor in counselors)
            {
                counselor.SquadId = null;
            }

            _context.Squads.Remove(squad);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Отряд удален" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }
}