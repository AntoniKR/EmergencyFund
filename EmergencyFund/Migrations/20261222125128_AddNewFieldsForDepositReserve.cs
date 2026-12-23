using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EmergencyFund.Migrations
{
    /// <inheritdoc />
    public partial class AddNewFieldsForDepositReserve : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "FromReserve",
                table: "Deposits",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "ReserveUsed",
                table: "Deposits",
                type: "numeric",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FromReserve",
                table: "Deposits");

            migrationBuilder.DropColumn(
                name: "ReserveUsed",
                table: "Deposits");
        }
    }
}
