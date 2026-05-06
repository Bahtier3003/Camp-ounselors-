namespace CampAppAPI.DTOs;

public class CounselorDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
    public int? SquadId { get; set; }
    public string? SquadNumber { get; set; }
    public string? BuildingName { get; set; }
    public string? Room { get; set; }
}

public class CounselorSimpleDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
}

public class CreateCounselorRequest
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
}

public class UpdateCounselorRequest
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Position { get; set; } = string.Empty;
}

public class AssignCounselorRequest
{
    public int SquadId { get; set; }
}