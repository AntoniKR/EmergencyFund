using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EmergencyFund.Migrations
{
    /// <inheritdoc />
    public partial class RemoveFieldSumRubles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SumInRubles",
                table: "Currencies");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "SumInRubles",
                table: "Currencies",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);
        }
    }
}
