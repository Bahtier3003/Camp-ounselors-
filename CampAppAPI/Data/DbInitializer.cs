using CampAppAPI.Models;

namespace CampAppAPI.Data;

public static class DbInitializer
{
    public static void Initialize(AppDbContext context)
    {
        // Добавляем тестового пользователя (если нет)
        if (!context.Users.Any())
        {
            // Хэшируем пароль "admin123"
            string hashedPassword = BCrypt.Net.BCrypt.HashPassword("admin123");

            context.Users.Add(new User
            {
                Login = "admin",
                PasswordHash = hashedPassword,  // Используем хэш вместо 
                FullName = "Администратор",
                Position = "Старший вожатый",
                Email = "admin@camp.ru",
                Phone = "+79991234567",
                Role = "admin"  // Добавляем роль
            });
            context.SaveChanges();
        }

        // Добавляем тестовых вожатых (если нет)
        if (!context.Counselors.Any())
        {
            context.Counselors.AddRange(
                new Counselor { FullName = "Анна Иванова", Phone = "+79111234567", Position = "Вожатый", SquadId = null },
                new Counselor { FullName = "Мария Петрова", Phone = "+79111234568", Position = "Вожатый", SquadId = null },
                new Counselor { FullName = "Елена Сидорова", Phone = "+79111234569", Position = "Вожатый", SquadId = null }
            );
            context.SaveChanges();
        }
    }
}