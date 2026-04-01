export class WaitManager {
  /**
   * 按指定毫秒数执行异步等待。
   */
  async delay(ms: number): Promise<void> {
    // 将输入转换为可用的整数毫秒值，避免出现小数等待。
    const normalizedMs = Math.floor(ms);
    // 对非正数等待做快速返回，避免创建无意义定时器。
    if (normalizedMs <= 0) {
      return;
    }

    // 使用定时器包装 Promise，提供统一的等待能力。
    await new Promise<void>((resolve) => {
      setTimeout(resolve, normalizedMs);
    });
  }
}
