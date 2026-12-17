using EmergencyFund.Contracts.Metals;
using EmergencyFund.Services.Metals;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using EmergencyFund.Extensions;

namespace EmergencyFund.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/metals")]
    public class MetalsController : ControllerBase
    {
        private readonly IMetalService _metalService;
        public MetalsController(IMetalService metalService)
        {
            _metalService = metalService;
        }

        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<MetalResponse>>> GetAll()
        {
            var result = await _metalService.GetAllAsync(User.GetUserId());
            return Ok(result);
        }
        [HttpGet("{id}")]
        public async Task<ActionResult<MetalResponse>> GetById(Guid id)
        {
            var result = await _metalService.GetByIdAsync(User.GetUserId(), id);
            if(result is null)
                return NotFound();

            return Ok(result);
        }
        [HttpPost]
        public async Task<ActionResult<MetalResponse>> Create(CreateMetalRequest request)
        {
            var metal = await _metalService.CreateAsync(User.GetUserId(), request);

            return CreatedAtAction(nameof(GetById), new { id  = metal.Id }, metal);
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            bool result = await _metalService.DeleteAsync(User.GetUserId(), id);
            return result ? NoContent() : NotFound();
        }

        [HttpPatch("{id}")]
        public async Task<ActionResult<MetalResponse>> Update(Guid id, UpdateMetalRequest request)
        {
            var result = await _metalService.UpdateAsync(User.GetUserId(), id, request);
            if(result is null)
                return NotFound();
            return result;
        }
    }
}
