using EmergencyFund.Contracts.Deposits;
using EmergencyFund.Services.Deposits;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using EmergencyFund.Extensions;

namespace EmergencyFund.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/deposits")]
    public class DepositsController : ControllerBase
    {
        private readonly IDepositService _depositService;
        public DepositsController(IDepositService depositService)
        {
            _depositService = depositService;
        }

        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<DepositResponse>>> GetAll([FromQuery] bool? isClosed = null)
        {
            var result = await _depositService.GetAllAsync(User.GetUserId(), isClosed);
            return Ok(result);
        }
        [HttpGet("{id}")]
        public async Task<ActionResult<DepositResponse>> GetById(Guid id)
        {
            var result = await _depositService.GetByIdAsync(User.GetUserId(), id);
            if(result is null)
                return NotFound();

            return Ok(result);
        }
        [HttpPost]
        public async Task<ActionResult<DepositResponse>> Create(CreateDepositRequest request)
        {
            var deposit = await _depositService.CreateAsync(User.GetUserId(), request);

            return CreatedAtAction(nameof(GetById), new { id  = deposit.Id }, deposit);
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            bool result = await _depositService.DeleteAsync(User.GetUserId(), id);
            return result ? NoContent() : NotFound();
        }

        [HttpPatch("{id}")]
        public async Task<ActionResult<DepositResponse>> Update(Guid id, UpdateDepositRequest request)
        {
            var result = await _depositService.UpdateAsync(User.GetUserId(), id, request);
            if(result is null)
                return NotFound();
            return result;
        }
        [HttpPost("calculate")]
        public async Task<ActionResult<DepositCalculationResponse>> Calculate(CreateDepositRequest request)
        {
            var result = await _depositService.CalculateAsync(request);
            return Ok(result);
        }
        [HttpPost("{id}/close")]
        public async Task<ActionResult> Close(Guid id, CloseDepositRequest request)
        {
            var result = await _depositService.CloseAsync(User.GetUserId(), id, request);
            if (result is null)
                return NotFound();
            return Ok(result);
        }
    }
}
