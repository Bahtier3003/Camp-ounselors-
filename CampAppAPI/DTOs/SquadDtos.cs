namespace CampAppAPI.DTOs;

public class SquadDto
{
    public int Id { get; set; }
    public int Number { get; set; }
    public string BuildingName { get; set; } = string.Empty;
    public int FloorNumber { get; set; }
    public string Room { get; set; } = string.Empty;
    public int ChildrenCount { get; set; }
    public string? ShiftNumber { get; set; }
    public string? ShiftPeriod { get; set; }
    public List<string>? Rooms { get; set; }
    public List<CounselorSimpleDto>? Counselors { get; set; }
}

public class CreateSquadRequest
{
    public int Number { get; set; }
    public string BuildingName { get; set; } = string.Empty;
    public int FloorNumber { get; set; }
    public string Room { get; set; } = string.Empty;
    public int ChildrenCount { get; set; }
    public string? ShiftNumber { get; set; }
    public string? ShiftPeriod { get; set; }
    public List<int>? CounselorIds { get; set; }
    public List<string>? Rooms { get; set; }
}

public class UpdateSquadRequest
{
    public int Number { get; set; }
    public string BuildingName { get; set; } = string.Empty;
    public int FloorNumber { get; set; }
    public string Room { get; set; } = string.Empty;
    public int ChildrenCount { get; set; }
    public string? ShiftNumber { get; set; }
    public string? ShiftPeriod { get; set; }
    public List<int>? CounselorIds { get; set; }
    public List<string>? Rooms { get; set; }
}