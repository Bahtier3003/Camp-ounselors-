using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CampAppAPI.Data;
using CampAppAPI.DTOs;
using CampAppAPI.Models;
using Microsoft.AspNetCore.Authorization;
using BCrypt.Net;

namespace CampAppAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest request)
    {
        var user = _context.Users.FirstOrDefault(u => u.Login == request.Login);

        if (user == null)
            return Unauthorized(new { message = "Неверный логин или пароль" });

        // Проверяем хэш пароля
        bool isValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);

        if (!isValid)
            return Unauthorized(new { message = "Неверный логин или пароль" });

        var token = GenerateJwtToken(user);

        return Ok(new AuthResponse
        {
            Token = token,
            User = new UserDto
            {
                Id = user.Id,
                Login = user.Login,
                FullName = user.FullName,
                Position = user.Position,
                Email = user.Email,
                Phone = user.Phone,
                Role = user.Role
            }
        });
    }

    [HttpPost("register")]
    public IActionResult Register([FromBody] RegisterRequest request)
    {
        if (_context.Users.Any(u => u.Login == request.Login))
            return BadRequest(new { message = "Пользователь с таким логином уже существует" });

        string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

        var user = new User
        {
            Login = request.Login,
            PasswordHash = passwordHash,
            FullName = request.FullName,
            Position = request.Position ?? "Вожатый",
            Email = request.Email ?? "",
            Phone = request.Phone ?? "",
            Role = "user"
        };

        _context.Users.Add(user);
        _context.SaveChanges();

        var token = GenerateJwtToken(user);

        return Ok(new AuthResponse
        {
            Token = token,
            User = new UserDto
            {
                Id = user.Id,
                Login = user.Login,
                FullName = user.FullName,
                Position = user.Position,
                Email = user.Email,
                Phone = user.Phone,
                Role = user.Role
            }
        });
    }

    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null)
            return Unauthorized();

        var user = _context.Users.Find(int.Parse(userId));

        if (user == null)
            return NotFound();

        return Ok(new UserDto
        {
            Id = user.Id,
            Login = user.Login,
            FullName = user.FullName,
            Position = user.Position,
            Email = user.Email,
            Phone = user.Phone,
            Role = user.Role
        });
    }

    [Authorize]
    [HttpPut("profile")]
    public IActionResult UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null)
            return Unauthorized();

        var user = _context.Users.Find(int.Parse(userId));
        if (user == null)
            return NotFound();

        user.FullName = request.FullName;
        user.Position = request.Position;
        user.Email = request.Email;
        user.Phone = request.Phone;

        _context.SaveChanges();

        return Ok(new UserDto
        {
            Id = user.Id,
            Login = user.Login,
            FullName = user.FullName,
            Position = user.Position,
            Email = user.Email,
            Phone = user.Phone,
            Role = user.Role
        });
    }

    [Authorize]
    [HttpPut("password")]
    public IActionResult ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null)
            return Unauthorized();

        var user = _context.Users.Find(int.Parse(userId));
        if (user == null)
            return NotFound();

        // Проверяем текущий пароль (только через хэш)
        bool currentPasswordValid = BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash);

        if (!currentPasswordValid)
            return BadRequest(new { message = "Неверный текущий пароль" });

        // Хэшируем новый пароль
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        _context.SaveChanges();

        return Ok(new { message = "Пароль успешно изменен" });
    }

    private string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"] ?? "supersecretkey1234567890min32chars"));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Login),
            new Claim(ClaimTypes.Role, user.Role ?? "user")
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"] ?? "CampAppAPI",
            audience: _configuration["Jwt:Audience"] ?? "CampAppAPI",
            claims: claims,
            expires: DateTime.Now.AddHours(8),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}