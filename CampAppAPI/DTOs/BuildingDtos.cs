namespace CampAppAPI.DTOs;

public class BuildingDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public List<FloorInfoDto> Floors { get; set; } = new();
}

public class FloorInfoDto
{
    public int Number { get; set; }
    public List<string> Rooms { get; set; } = new();
    public List<SquadDto> Squads { get; set; } = new();
}