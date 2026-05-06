using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CampAppAPI.Data;
using CampAppAPI.DTOs;
using CampAppAPI.Models;

namespace CampAppAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CounselorsController : ControllerBase
{
    private readonly AppDbContext _context;

    public CounselorsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status, [FromQuery] string? search)
    {
        try
        {
            var query = _context.Counselors.Include(c => c.Squad).AsQueryable();

            if (status == "free")
                query = query.Where(c => c.SquadId == null);
            else if (status == "assigned")
                query = query.Where(c => c.SquadId != null);

            if (!string.IsNullOrEmpty(search))
                query = query.Where(c => c.FullName.Contains(search));

            var counselors = await query.ToListAsync();

            var result = counselors.Select(c => new CounselorDto
            {
                Id = c.Id,
                FullName = c.FullName ?? "Без имени",
                Phone = c.Phone ?? "Не указан",
                Position = c.Position ?? "Вожатый",
                SquadId = c.SquadId,
                SquadNumber = c.Squad?.Number.ToString(),
                BuildingName = c.Squad?.BuildingName,
                Room = c.Squad?.Room
            }).ToList();

            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpGet("free")]
    public async Task<IActionResult> GetFree()
    {
        try
        {
            var counselors = await _context.Counselors
                .Where(c => c.SquadId == null)
                .ToListAsync();

            var result = counselors.Select(c => new CounselorDto
            {
                Id = c.Id,
                FullName = c.FullName ?? "Без имени",
                Phone = c.Phone ?? "Не указан",
                Position = c.Position ?? "Вожатый",
                SquadId = null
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
            var counselor = await _context.Counselors
                .Include(c => c.Squad)
                .FirstOrDefaultAsync(c => c.Id == id);

            if (counselor == null)
                return NotFound(new { message = "Вожатый не найден" });

            return Ok(new CounselorDto
            {
                Id = counselor.Id,
                FullName = counselor.FullName ?? "Без имени",
                Phone = counselor.Phone ?? "Не указан",
                Position = counselor.Position ?? "Вожатый",
                SquadId = counselor.SquadId,
                SquadNumber = counselor.Squad?.Number.ToString(),
                BuildingName = counselor.Squad?.BuildingName,
                Room = counselor.Squad?.Room
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCounselorRequest request)
    {
        try
        {
            var counselor = new Counselor
            {
                FullName = request.FullName ?? "Без имени",
                Phone = request.Phone ?? "Не указан",
                Position = request.Position ?? "Вожатый",
                SquadId = null
            };

            _context.Counselors.Add(counselor);
            await _context.SaveChangesAsync();

            return Ok(new CounselorDto
            {
                Id = counselor.Id,
                FullName = counselor.FullName,
                Phone = counselor.Phone,
                Position = counselor.Position,
                SquadId = null
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateCounselorRequest request)
    {
        try
        {
            var counselor = await _context.Counselors.FindAsync(id);
            if (counselor == null)
                return NotFound(new { message = "Вожатый не найден" });

            counselor.FullName = request.FullName ?? "Без имени";
            counselor.Phone = request.Phone ?? "Не указан";
            counselor.Position = request.Position ?? "Вожатый";

            await _context.SaveChangesAsync();

            return Ok(new CounselorDto
            {
                Id = counselor.Id,
                FullName = counselor.FullName,
                Phone = counselor.Phone,
                Position = counselor.Position,
                SquadId = counselor.SquadId
            });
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
            var counselor = await _context.Counselors.FindAsync(id);
            if (counselor == null)
                return NotFound(new { message = "Вожатый не найден" });

            _context.Counselors.Remove(counselor);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Вожатый удален" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpPost("{id}/assign")]
    public async Task<IActionResult> Assign(int id, [FromBody] AssignCounselorRequest request)
    {
        try
        {
            var counselor = await _context.Counselors.FindAsync(id);
            if (counselor == null)
                return NotFound(new { message = "Вожатый не найден" });

            var squad = await _context.Squads.FindAsync(request.SquadId);
            if (squad == null)
                return NotFound(new { message = "Отряд не найден" });

            counselor.SquadId = request.SquadId;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Вожатый назначен в отряд" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpPost("{id}/release")]
    public async Task<IActionResult> Release(int id)
    {
        try
        {
            var counselor = await _context.Counselors.FindAsync(id);
            if (counselor == null)
                return NotFound(new { message = "Вожатый не найден" });

            counselor.SquadId = null;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Вожатый освобожден" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message });
        }
    }
}