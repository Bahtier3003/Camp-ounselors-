namespace CampAppAPI.Models;

public class Squad
{
    public int Id { get; set; }
    public int Number { get; set; }
    public string BuildingName { get; set; } = string.Empty;
    public int FloorNumber { get; set; }
    public string Room { get; set; } = string.Empty;
    public int ChildrenCount { get; set; }
    public string? ShiftNumber { get; set; }
    public string? ShiftPeriod { get; set; }
    public string? Rooms { get; set; }  
    public virtual ICollection<Counselor> Counselors { get; set; } = new List<Counselor>();
}