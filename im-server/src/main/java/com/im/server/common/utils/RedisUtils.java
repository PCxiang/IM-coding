package com.im.server.common.utils;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.CollectionUtils;

import java.util.*;
import java.util.concurrent.TimeUnit;

/**
 * Redis工具类
 * 提供Redis常用操作的封装方法
 *
 * @author IM Team
 * @since 1.0.0
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RedisUtils {

    private final RedisTemplate<String, Object> redisTemplate;

    // ==================== 通用操作 ====================

    /**
     * 设置过期时间
     *
     * @param key  键
     * @param time 过期时间（秒）
     * @return true-成功，false-失败
     */
    public boolean expire(String key, long time) {
        try {
            if (time > 0) {
                redisTemplate.expire(key, time, TimeUnit.SECONDS);
            }
            return true;
        } catch (Exception e) {
            log.error("设置过期时间失败: key={}, time={}", key, time, e);
            return false;
        }
    }

    /**
     * 获取过期时间
     *
     * @param key 键
     * @return 过期时间（秒），-1表示永久有效，-2表示键不存在
     */
    public long getExpire(String key) {
        return redisTemplate.getExpire(key, TimeUnit.SECONDS);
    }

    /**
     * 判断键是否存在
     *
     * @param key 键
     * @return true-存在，false-不存在
     */
    public boolean hasKey(String key) {
        try {
            return Boolean.TRUE.equals(redisTemplate.hasKey(key));
        } catch (Exception e) {
            log.error("判断键是否存在失败: key={}", key, e);
            return false;
        }
    }

    /**
     * 删除键
     *
     * @param key 键（可以传多个）
     */
    public void delete(String... key) {
        if (key != null && key.length > 0) {
            if (key.length == 1) {
                redisTemplate.delete(key[0]);
            } else {
                redisTemplate.delete(Arrays.asList(key));
            }
        }
    }

    // ==================== String类型操作 ====================

    /**
     * 设置值
     *
     * @param key   键
     * @param value 值
     * @return true-成功，false-失败
     */
    public boolean set(String key, Object value) {
        try {
            redisTemplate.opsForValue().set(key, value);
            return true;
        } catch (Exception e) {
            log.error("设置值失败: key={}, value={}", key, value, e);
            return false;
        }
    }

    /**
     * 设置值并设置过期时间
     *
     * @param key   键
     * @param value 值
     * @param time  过期时间（秒），time > 0有效，time <= 0不设置过期时间
     * @return true-成功，false-失败
     */
    public boolean set(String key, Object value, long time) {
        try {
            if (time > 0) {
                redisTemplate.opsForValue().set(key, value, time, TimeUnit.SECONDS);
            } else {
                set(key, value);
            }
            return true;
        } catch (Exception e) {
            log.error("设置值失败: key={}, value={}, time={}", key, value, time, e);
            return false;
        }
    }

    /**
     * 设置值（如果不存在）
     *
     * @param key   键
     * @param value 值
     * @param time  过期时间（秒）
     * @return true-成功，false-失败
     */
    public boolean setIfAbsent(String key, Object value, long time) {
        try {
            Boolean result = redisTemplate.opsForValue().setIfAbsent(key, value, time, TimeUnit.SECONDS);
            return Boolean.TRUE.equals(result);
        } catch (Exception e) {
            log.error("设置值失败（不存在时设置）: key={}, value={}, time={}", key, value, time, e);
            return false;
        }
    }

    /**
     * 获取值
     *
     * @param key 键
     * @return 值
     */
    public Object get(String key) {
        return key == null ? null : redisTemplate.opsForValue().get(key);
    }

    /**
     * 递增
     *
     * @param key   键
     * @param delta 递增因子（大于0）
     * @return 递增后的值
     */
    public long increment(String key, long delta) {
        if (delta < 0) {
            throw new IllegalArgumentException("递增因子必须大于0");
        }
        return redisTemplate.opsForValue().increment(key, delta);
    }

    /**
     * 递减
     *
     * @param key   键
     * @param delta 递减因子（大于0）
     * @return 递减后的值
     */
    public long decrement(String key, long delta) {
        if (delta < 0) {
            throw new IllegalArgumentException("递减因子必须大于0");
        }
        return redisTemplate.opsForValue().decrement(key, delta);
    }

    // ==================== Hash类型操作 ====================

    /**
     * 获取Hash中的值
     *
     * @param key  键
     * @param item 项
     * @return 值
     */
    public Object hGet(String key, String item) {
        return redisTemplate.opsForHash().get(key, item);
    }

    /**
     * 获取Hash中所有键值对
     *
     * @param key 键
     * @return Map对象
     */
    public Map<Object, Object> hGetAll(String key) {
        return redisTemplate.opsForHash().entries(key);
    }

    /**
     * 设置Hash中的多个键值对
     *
     * @param key 键
     * @param map 对应多个键值
     * @return true-成功，false-失败
     */
    public boolean hSetAll(String key, Map<String, Object> map) {
        try {
            redisTemplate.opsForHash().putAll(key, map);
            return true;
        } catch (Exception e) {
            log.error("设置Hash失败: key={}", key, e);
            return false;
        }
    }

    /**
     * 设置Hash中的单个键值对
     *
     * @param key   键
     * @param item  项
     * @param value 值
     * @return true-成功，false-失败
     */
    public boolean hSet(String key, String item, Object value) {
        try {
            redisTemplate.opsForHash().put(key, item, value);
            return true;
        } catch (Exception e) {
            log.error("设置Hash失败: key={}, item={}", key, item, e);
            return false;
        }
    }

    /**
     * 删除Hash中的值
     *
     * @param key  键
     * @param item 项（可以传多个）
     */
    public void hDelete(String key, Object... item) {
        redisTemplate.opsForHash().delete(key, item);
    }

    /**
     * 判断Hash中是否存在该项
     *
     * @param key  键
     * @param item 项
     * @return true-存在，false-不存在
     */
    public boolean hHasKey(String key, String item) {
        return redisTemplate.opsForHash().hasKey(key, item);
    }

    /**
     * Hash递增
     *
     * @param key   键
     * @param item  项
     * @param delta 递增因子（大于0）
     * @return 递增后的值
     */
    public double hIncrement(String key, String item, double delta) {
        return redisTemplate.opsForHash().increment(key, item, delta);
    }

    // ==================== Set类型操作 ====================

    /**
     * 获取Set中的所有值
     *
     * @param key 键
     * @return Set集合
     */
    public Set<Object> sGet(String key) {
        try {
            return redisTemplate.opsForSet().members(key);
        } catch (Exception e) {
            log.error("获取Set失败: key={}", key, e);
            return null;
        }
    }

    /**
     * 向Set中添加值
     *
     * @param key    键
     * @param values 值（可以传多个）
     * @return 成功个数
     */
    public long sSet(String key, Object... values) {
        try {
            return redisTemplate.opsForSet().add(key, values);
        } catch (Exception e) {
            log.error("添加Set失败: key={}", key, e);
            return 0;
        }
    }

    /**
     * 向Set中添加值并设置过期时间
     *
     * @param key    键
     * @param time   过期时间（秒）
     * @param values 值（可以传多个）
     * @return 成功个数
     */
    public long sSetAndTime(String key, long time, Object... values) {
        try {
            Long count = redisTemplate.opsForSet().add(key, values);
            if (time > 0) {
                expire(key, time);
            }
            return count;
        } catch (Exception e) {
            log.error("添加Set失败: key={}, time={}", key, time, e);
            return 0;
        }
    }

    /**
     * 获取Set的大小
     *
     * @param key 键
     * @return 大小
     */
    public long sGetSize(String key) {
        try {
            return redisTemplate.opsForSet().size(key);
        } catch (Exception e) {
            log.error("获取Set大小失败: key={}", key, e);
            return 0;
        }
    }

    /**
     * 移除Set中的值
     *
     * @param key    键
     * @param values 值（可以传多个）
     * @return 移除个数
     */
    public long sRemove(String key, Object... values) {
        try {
            return redisTemplate.opsForSet().remove(key, values);
        } catch (Exception e) {
            log.error("移除Set失败: key={}", key, e);
            return 0;
        }
    }

    // ==================== List类型操作 ====================

    /**
     * 获取List中的内容
     *
     * @param key   键
     * @param start 开始位置
     * @param end   结束位置（0到-1表示所有值）
     * @return List集合
     */
    public List<Object> lGet(String key, long start, long end) {
        try {
            return redisTemplate.opsForList().range(key, start, end);
        } catch (Exception e) {
            log.error("获取List失败: key={}", key, e);
            return null;
        }
    }

    /**
     * 获取List的大小
     *
     * @param key 键
     * @return 大小
     */
    public long lGetSize(String key) {
        try {
            return redisTemplate.opsForList().size(key);
        } catch (Exception e) {
            log.error("获取List大小失败: key={}", key, e);
            return 0;
        }
    }

    /**
     * 通过索引获取List中的值
     *
     * @param key   键
     * @param index 索引（index >= 0时，0表头元素；index < 0时，-1表尾元素）
     * @return 值
     */
    public Object lGetIndex(String key, long index) {
        try {
            return redisTemplate.opsForList().index(key, index);
        } catch (Exception e) {
            log.error("获取List索引值失败: key={}, index={}", key, index, e);
            return null;
        }
    }

    /**
     * 向List中添加值（右边添加）
     *
     * @param key   键
     * @param value 值
     * @return true-成功，false-失败
     */
    public boolean lSet(String key, Object value) {
        try {
            redisTemplate.opsForList().rightPush(key, value);
            return true;
        } catch (Exception e) {
            log.error("添加List失败: key={}", key, e);
            return false;
        }
    }

    /**
     * 向List中添加多个值（右边添加）
     *
     * @param key    键
     * @param values 值
     * @return true-成功，false-失败
     */
    public boolean lSetAll(String key, List<Object> values) {
        try {
            redisTemplate.opsForList().rightPushAll(key, values);
            return true;
        } catch (Exception e) {
            log.error("添加List失败: key={}", key, e);
            return false;
        }
    }

    /**
     * 更新List中指定索引的值
     *
     * @param key   键
     * @param index 索引
     * @param value 值
     * @return true-成功，false-失败
     */
    public boolean lUpdateIndex(String key, long index, Object value) {
        try {
            redisTemplate.opsForList().set(key, index, value);
            return true;
        } catch (Exception e) {
            log.error("更新List失败: key={}, index={}", key, index, e);
            return false;
        }
    }

    /**
     * 移除List中的值
     *
     * @param key   键
     * @param count 移除个数
     * @param value 值
     * @return 移除个数
     */
    public long lRemove(String key, long count, Object value) {
        try {
            return redisTemplate.opsForList().remove(key, count, value);
        } catch (Exception e) {
            log.error("移除List失败: key={}, count={}", key, count, e);
            return 0;
        }
    }
}